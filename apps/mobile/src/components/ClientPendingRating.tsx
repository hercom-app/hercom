import { useEffect, useState } from "react";
import { Modal, Platform, ScrollView, Text, View } from "react-native";
import { initialWindowMetrics, useSafeAreaInsets } from "react-native-safe-area-context";
import { useMutation, useQuery } from "convex/react";
import { api } from "@proyecto/backend";
import type { Id } from "@proyecto/backend/dataModel";
import { RateServiceStars } from "./RateServiceStars";
import { TripSummaryModal } from "./TripSummaryModal";
import { TripPaymentMethodPicker } from "./TripPaymentMethodPicker";
import { MobilityCtaButton } from "./MobilityCtaButton";
import { BLUE_ROLES, HERCOM_COLORS, MOBILITY, POPPINS, TABULAR } from "../constants/theme";
import { convexErrorMessage } from "../lib/convexErrorMessage";
import type { TripPaymentMethod } from "../lib/tripPaymentMethods";

/** Si el cliente cerró la app sin valorar, la valoración vuelve a aparecer. */
export function ClientPendingRating() {
  const insets = useSafeAreaInsets();
  const topGap = Math.max(insets.top, initialWindowMetrics?.insets.top ?? 0);
  const bottomGap = Math.max(
    insets.bottom,
    initialWindowMetrics?.insets.bottom ?? 0,
    Platform.OS === "android" ? 28 : 12,
  );
  const pending = useQuery(api.serviceRatings.pendingForMe, {});
  const rateService = useMutation(api.serviceRatings.rateService);
  const confirmBalancePaid = useMutation(api.payments.confirmBalancePaid);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ratedId, setRatedId] = useState<string | null>(null);
  const [summaryId, setSummaryId] = useState<Id<"services"> | null>(null);
  const [balanceMethod, setBalanceMethod] = useState<TripPaymentMethod | null>(null);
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
  const needsBalance = balanceContext !== undefined && balanceDue > 0.01 && !balanceConfirmed;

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
    if (needsBalance && balanceMethod === null) {
      setError("Elige cómo pagaste el saldo.");
      return;
    }
    if (ratingScore < 1) {
      setError("Toca las estrellas para calificar.");
      return;
    }
    const trimmed = ratingComment.trim();
    setSubmitting(true);
    setError(null);
    const send = async () => {
      if (needsBalance && balanceMethod !== null) {
        await confirmBalancePaid({
          serviceId: serviceId as Id<"services">,
          method: balanceMethod,
        });
      }
      await rateService({
        serviceId: serviceId as Id<"services">,
        score: ratingScore,
        ...(trimmed !== "" ? { comment: trimmed } : {}),
      });
    };
    void send()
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
      <Modal
        visible={serviceId !== null}
        animationType="slide"
        statusBarTranslucent
        onRequestClose={() => {}}
      >
        <View style={{ flex: 1, backgroundColor: MOBILITY.canvas, paddingTop: topGap }}>
            <ScrollView
              style={{ flex: 1 }}
              contentContainerStyle={{
                paddingHorizontal: 20,
                paddingTop: 8,
                paddingBottom: 96 + bottomGap,
              }}
              keyboardShouldPersistTaps="handled"
              automaticallyAdjustKeyboardInsets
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

              {needsBalance && (
                <View
                  style={{
                    marginBottom: 4,
                    backgroundColor: MOBILITY.surface,
                    borderRadius: MOBILITY.radius.card,
                    borderWidth: 1,
                    borderColor: MOBILITY.border,
                    paddingHorizontal: 16,
                    paddingTop: 18,
                    paddingBottom: 16,
                    alignItems: "center",
                  }}
                >
                  <View
                    style={{
                      alignSelf: "stretch",
                      backgroundColor: BLUE_ROLES.actionSoft,
                      borderRadius: 16,
                      paddingVertical: 16,
                      paddingHorizontal: 16,
                      alignItems: "center",
                    }}
                  >
                    <Text
                      style={{
                        fontFamily: POPPINS.medium,
                        fontSize: 13,
                        lineHeight: 18,
                        letterSpacing: 0.6,
                        textTransform: "uppercase",
                        color: HERCOM_COLORS.primaryDark,
                      }}
                    >
                      Saldo a cancelar
                    </Text>
                    <Text
                      style={{
                        marginTop: 2,
                        fontFamily: POPPINS.bold,
                        fontSize: 40,
                        lineHeight: 46,
                        color: MOBILITY.ink,
                        ...TABULAR,
                      }}
                    >
                      {`S/ ${balanceDue.toFixed(2)}`}
                    </Text>
                    {balanceContext !== undefined && balanceContext !== null && (
                      <Text
                        style={{
                          marginTop: 4,
                          fontFamily: POPPINS.regular,
                          fontSize: 14,
                          lineHeight: 20,
                          color: MOBILITY.muted,
                          textAlign: "center",
                        }}
                      >
                        {`Total S/ ${balanceContext.serviceTotal.toFixed(2)} · adelanto S/ ${balanceContext.advanceAmount.toFixed(2)}`}
                      </Text>
                    )}
                  </View>
                  <Text
                    style={{
                      alignSelf: "stretch",
                      marginTop: 16,
                      marginBottom: 10,
                      fontFamily: POPPINS.semibold,
                      fontSize: 15,
                      lineHeight: 20,
                      color: MOBILITY.ink,
                    }}
                  >
                    ¿Con qué lo pagaste?
                  </Text>
                  <View style={{ alignSelf: "stretch" }}>
                    <TripPaymentMethodPicker
                      value={balanceMethod}
                      onChange={(method) => {
                        setBalanceMethod(method);
                        setError(null);
                      }}
                    />
                  </View>
                </View>
              )}

              <RateServiceStars
                title="¿Cómo estuvo el servicio?"
                subtitle="Tu valoración queda en el perfil del chofer."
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
                position: "absolute",
                left: 0,
                right: 0,
                bottom: 0,
                paddingHorizontal: 20,
                paddingTop: 12,
                paddingBottom: bottomGap,
                borderTopWidth: 1,
                borderTopColor: MOBILITY.border,
                backgroundColor: MOBILITY.surface,
                zIndex: 10,
                elevation: 12,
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
              ) : needsBalance && balanceMethod === null ? (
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
                  Elige cómo pagaste el saldo.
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
        </View>
      </Modal>
      <TripSummaryModal serviceId={summaryId} onClose={() => setSummaryId(null)} />
    </>
  );
}