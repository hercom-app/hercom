import { useEffect, useState } from "react";
import { Modal, Text, View } from "react-native";
import { useMutation, useQuery } from "convex/react";
import { api } from "@proyecto/backend";
import type { Id } from "@proyecto/backend/dataModel";
import { RateServiceStars } from "./RateServiceStars";
import { RatingScreenFrame } from "./RatingScreenFrame";
import { TripSummaryModal } from "./TripSummaryModal";
import { TripPaymentMethodPicker } from "./TripPaymentMethodPicker";
import { BLUE_ROLES, HERCOM_COLORS, MOBILITY, POPPINS, TABULAR } from "../constants/theme";
import { convexErrorMessage } from "../lib/convexErrorMessage";
import type { TripPaymentMethod } from "../lib/tripPaymentMethods";

/** Si el cliente cerró la app sin valorar, la valoración vuelve a aparecer. */
export function ClientPendingRating() {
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
  const [ratingTagIds, setRatingTagIds] = useState<Id<"ratingTags">[]>([]);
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
    setRatingTagIds([]);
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
        ...(ratingTagIds.length > 0 ? { tagIds: ratingTagIds } : {}),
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

  const notice =
    error !== null
      ? { text: error, tone: "danger" as const }
      : needsBalance && balanceMethod === null
        ? { text: "Elige cómo pagaste el saldo.", tone: "muted" as const }
        : ratingScore < 1
          ? { text: "Toca las estrellas para calificar.", tone: "muted" as const }
          : null;

  return (
    <>
      <Modal
        visible={serviceId !== null}
        animationType="slide"
        statusBarTranslucent
        onRequestClose={() => {}}
      >
        <RatingScreenFrame
          title="Valora tu viaje"
          submitting={submitting}
          onSubmit={submitRating}
          notice={notice}
        >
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
                audience="driver"
                title="¿Cómo estuvo el servicio?"
                subtitle="Tu valoración queda en el perfil del chofer."
                submitting={submitting}
                error={null}
                hideSubmitButton
                score={ratingScore}
                onScoreChange={setRatingScore}
                comment={ratingComment}
                onCommentChange={setRatingComment}
                tagIds={ratingTagIds}
                onTagIdsChange={setRatingTagIds}
                onSubmit={() => {}}
              />
        </RatingScreenFrame>
      </Modal>
      <TripSummaryModal serviceId={summaryId} onClose={() => setSummaryId(null)} />
    </>
  );
}