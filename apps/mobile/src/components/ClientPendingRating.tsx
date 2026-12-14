import { useEffect, useState } from "react";
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  Text,
  View,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { useMutation, useQuery } from "convex/react";
import { api } from "@proyecto/backend";
import type { Id } from "@proyecto/backend/dataModel";
import { RateServiceStars } from "./RateServiceStars";
import { TripSummaryModal } from "./TripSummaryModal";
import { BalancePaymentPicker } from "./TripPaymentMethodPicker";
import { ClientTripPaymentBreakdown } from "./ClientTripPaymentBreakdown";
import { MobilityCtaButton } from "./MobilityCtaButton";
import { HERCOM_COLORS, MOBILITY, POPPINS } from "../constants/theme";
import { convexErrorMessage } from "../lib/convexErrorMessage";
import type { TripPaymentMethod } from "../lib/tripPaymentMethods";

/** Si el cliente cerró la app sin valorar, la valoración vuelve a aparecer. */
export function ClientPendingRating() {
  const insets = useSafeAreaInsets();
  const pending = useQuery(api.serviceRatings.pendingForMe, {});
  const rateService = useMutation(api.serviceRatings.rateService);
  const confirmBalancePaid = useMutation(api.payments.confirmBalancePaid);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ratedId, setRatedId] = useState<string | null>(null);
  const [summaryId, setSummaryId] = useState<Id<"services"> | null>(null);
  const [balanceMethod, setBalanceMethod] = useState<TripPaymentMethod | null>(null);
  const [balanceSending, setBalanceSending] = useState(false);
  const [ratingScore, setRatingScore] = useState(0);
  const [ratingComment, setRatingComment] = useState("");
  const pendingId = pending?.clientServiceId ?? null;
  const serviceId =
    pendingId !== null && pendingId !== ratedId && summaryId === null ? pendingId : null;
  const balanceContext = useQuery(
    api.payments.balanceContextForMyService,
    serviceId !== null ? { serviceId: serviceId as Id<"services"> } : "skip",
  );
  const balanceDue = balanceContext?.balanceDue ?? 0;
  const balanceConfirmed = balanceContext?.clientPaidAt != null;
  const ratingBlocked =
    balanceContext !== undefined && balanceDue > 0.01 && !balanceConfirmed;

  useEffect(() => {
    if (serviceId === null) {
      return;
    }
    setRatingScore(0);
    setRatingComment("");
    setBalanceMethod(null);
    setError(null);
  }, [serviceId]);

  const submitRating = () => {
    if (serviceId === null || submitting) {
      return;
    }
    if (ratingBlocked) {
      setError("Primero confirma el pago del saldo del viaje.");
      return;
    }
    if (ratingScore < 1) {
      setError("Toca las estrellas para calificar.");
      return;
    }
    const trimmed = ratingComment.trim();
    setSubmitting(true);
    setError(null);
    void rateService({
      serviceId: serviceId as Id<"services">,
      score: ratingScore,
      ...(trimmed !== "" ? { comment: trimmed } : {}),
    })
      .then(() => {
        setRatedId(serviceId);
        setSummaryId(serviceId as Id<"services">);
      })
      .catch((rateError) => {
        setError(convexErrorMessage(rateError, "No se pudo enviar la valoración."));
      })
      .finally(() => setSubmitting(false));
  };

  return (
    <>
      <Modal visible={serviceId !== null} animationType="slide" onRequestClose={() => {}}>
        <SafeAreaView
          style={{ flex: 1, backgroundColor: MOBILITY.canvas }}
          edges={["top", "left", "right"]}
        >
          <KeyboardAvoidingView
            style={{ flex: 1 }}
            behavior={Platform.OS === "ios" ? "padding" : undefined}
          >
            <ScrollView
              style={{ flex: 1 }}
              contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 16 }}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              <Text
                style={{
                  fontFamily: POPPINS.bold,
                  fontSize: 28,
                  lineHeight: 34,
                  color: MOBILITY.ink,
                  textAlign: "center",
                  marginBottom: 8,
                }}
              >
                Valora tu viaje
              </Text>

              {balanceDue > 0.01 && !balanceConfirmed && (
                <View
                  style={{
                    marginBottom: 12,
                    backgroundColor: MOBILITY.surface,
                    borderRadius: MOBILITY.radius.card,
                    borderWidth: 1,
                    borderColor: MOBILITY.border,
                    padding: 16,
                  }}
                >
                  {balanceContext !== undefined && balanceContext !== null && (
                    <ClientTripPaymentBreakdown
                      serviceTotal={balanceContext.serviceTotal}
                      advanceAmount={balanceContext.advanceAmount}
                      balanceDue={balanceContext.balanceDue}
                    />
                  )}
                  <Text
                    style={{
                      marginTop: 12,
                      marginBottom: 8,
                      fontFamily: POPPINS.semibold,
                      fontSize: 13,
                      color: MOBILITY.muted,
                      textTransform: "uppercase",
                      letterSpacing: 0.3,
                    }}
                  >
                    Saldo del viaje
                  </Text>
                  <BalancePaymentPicker
                    balanceDue={balanceDue}
                    advanceMethod={balanceContext?.advancePaymentMethod ?? null}
                    value={balanceMethod}
                    onChange={setBalanceMethod}
                  />
                  <MobilityCtaButton
                    style={{ marginTop: 12 }}
                    label={balanceSending ? "Guardando…" : "Confirmé el pago del saldo"}
                    onPress={() => {
                      if (balanceMethod === null || serviceId === null || balanceSending) {
                        return;
                      }
                      setBalanceSending(true);
                      setError(null);
                      void confirmBalancePaid({
                        serviceId: serviceId as Id<"services">,
                        method: balanceMethod,
                      })
                        .catch((balanceError) =>
                          setError(
                            convexErrorMessage(balanceError, "No se pudo registrar el saldo."),
                          ),
                        )
                        .finally(() => setBalanceSending(false));
                    }}
                    loading={balanceSending}
                    disabled={balanceSending}
                  />
                </View>
              )}

              <RateServiceStars
                title="¿Cómo estuvo el servicio?"
                subtitle={
                  pending?.clientLabel !== null && pending?.clientLabel !== undefined
                    ? pending.clientLabel
                    : "Tu valoración queda en el perfil del chofer."
                }
                submitting={submitting}
                error={null}
                hideSubmitButton
                score={ratingScore}
                onScoreChange={setRatingScore}
                comment={ratingComment}
                onCommentChange={setRatingComment}
                onSubmit={() => {}}
              />
            </ScrollView>

            <View
              style={{
                paddingHorizontal: 20,
                paddingTop: 14,
                paddingBottom: Math.max(insets.bottom, 16),
                borderTopWidth: 1,
                borderTopColor: MOBILITY.border,
                backgroundColor: MOBILITY.canvas,
                shadowColor: "#0B0B0C",
                shadowOffset: { width: 0, height: -4 },
                shadowOpacity: 0.08,
                shadowRadius: 12,
                elevation: 8,
              }}
            >
              {error !== null ? (
                <Text
                  style={{
                    marginBottom: 8,
                    fontFamily: POPPINS.medium,
                    fontSize: 14,
                    lineHeight: 20,
                    color: HERCOM_COLORS.danger,
                    textAlign: "center",
                  }}
                >
                  {error}
                </Text>
              ) : ratingBlocked ? (
                <Text
                  style={{
                    marginBottom: 8,
                    fontFamily: POPPINS.medium,
                    fontSize: 14,
                    lineHeight: 20,
                    color: MOBILITY.muted,
                    textAlign: "center",
                  }}
                >
                  Confirma el saldo para enviar tu valoración.
                </Text>
              ) : ratingScore < 1 ? (
                <Text
                  style={{
                    marginBottom: 8,
                    fontFamily: POPPINS.medium,
                    fontSize: 14,
                    lineHeight: 20,
                    color: MOBILITY.muted,
                    textAlign: "center",
                  }}
                >
                  Toca las estrellas para calificar.
                </Text>
              ) : null}
              <MobilityCtaButton
                label={submitting ? "Enviando…" : "Enviar valoración"}
                onPress={submitRating}
                loading={submitting}
                disabled={submitting}
              />
            </View>
          </KeyboardAvoidingView>
        </SafeAreaView>
      </Modal>
      <TripSummaryModal serviceId={summaryId} onClose={() => setSummaryId(null)} />
    </>
  );
}