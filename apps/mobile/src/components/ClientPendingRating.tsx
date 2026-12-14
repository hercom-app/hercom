import { useState } from "react";
import { Modal, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useMutation, useQuery } from "convex/react";
import { api } from "@proyecto/backend";
import type { Id } from "@proyecto/backend/dataModel";
import { RateServiceStars } from "./RateServiceStars";
import { TripSummaryModal } from "./TripSummaryModal";
import { BalancePaymentPicker } from "./TripPaymentMethodPicker";
import { ClientTripPaymentBreakdown } from "./ClientTripPaymentBreakdown";
import { UiButton } from "./ui";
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
  const pendingId = pending?.clientServiceId ?? null;
  const serviceId =
    pendingId !== null && pendingId !== ratedId && summaryId === null ? pendingId : null;
  const balanceContext = useQuery(
    api.payments.balanceContextForMyService,
    serviceId !== null ? { serviceId: serviceId as Id<"services"> } : "skip",
  );
  const balanceDue = balanceContext?.balanceDue ?? 0;
  const balanceConfirmed = balanceContext?.clientPaidAt != null;

  return (
    <>
      <Modal visible={serviceId !== null} animationType="slide" onRequestClose={() => {}}>
        <View
          style={{
            flex: 1,
            backgroundColor: MOBILITY.canvas,
            paddingTop: Math.max(insets.top, 16),
          }}
        >
          <ScrollView
            contentContainerStyle={{
              paddingHorizontal: 20,
              paddingBottom: Math.max(insets.bottom, 24),
            }}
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
                <View style={{ marginTop: 12 }}>
                  <UiButton
                    label={balanceSending ? "Guardando…" : "Confirmé el pago del saldo"}
                    onPress={() => {
                      if (balanceMethod === null || serviceId === null) {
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
                    disabled={balanceMethod === null || balanceSending}
                    loading={balanceSending}
                    size="md"
                  />
                </View>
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
              error={error}
              submitBlocked={
                balanceContext !== undefined && balanceDue > 0.01 && !balanceConfirmed
              }
              onSubmit={(score, comment) => {
                if (serviceId === null) {
                  return;
                }
                setSubmitting(true);
                setError(null);
                void rateService({
                  serviceId: serviceId as Id<"services">,
                  score,
                  ...(comment.trim() !== "" ? { comment: comment.trim() } : {}),
                })
                  .then(() => {
                    setRatedId(serviceId);
                    setSummaryId(serviceId as Id<"services">);
                  })
                  .catch((rateError) => {
                    setError(
                      convexErrorMessage(
                        rateError,
                        "No se pudo enviar la valoración.",
                      ),
                    );
                  })
                  .finally(() => setSubmitting(false));
              }}
            />
          </ScrollView>
        </View>
      </Modal>
      <TripSummaryModal serviceId={summaryId} onClose={() => setSummaryId(null)} />
    </>
  );
}