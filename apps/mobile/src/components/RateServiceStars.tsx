import { useState } from "react";
import { Text, TextInput, View } from "react-native";
import { MobilityCtaButton } from "./MobilityCtaButton";
import { MobilityStarPicker } from "./MobilityStarRating";
import { HERCOM_COLORS, MOBILITY, POPPINS } from "../constants/theme";

type RateServiceStarsProps = {
  submitting: boolean;
  error: string | null;
  onSubmit: (score: number, comment: string) => void;
  title?: string;
  subtitle?: string;
  /** Además de las estrellas, otro dato obligatorio sin completar. */
  submitBlocked?: boolean;
  blockedHint?: string;
  hideSubmitButton?: boolean;
  score?: number;
  onScoreChange?: (score: number) => void;
  comment?: string;
  onCommentChange?: (comment: string) => void;
};

export function RateServiceStars({
  submitting,
  error,
  onSubmit,
  title = "¿Cómo estuvo el servicio?",
  subtitle = "Tu valoración queda en el perfil del chofer.",
  submitBlocked = false,
  blockedHint,
  hideSubmitButton = false,
  score: scoreProp,
  onScoreChange,
  comment: commentProp,
  onCommentChange,
}: RateServiceStarsProps) {
  const [scoreInternal, setScoreInternal] = useState(0);
  const [commentInternal, setCommentInternal] = useState("");
  const [formHint, setFormHint] = useState<string | null>(null);
  const score = scoreProp ?? scoreInternal;
  const setScore = (value: number) => {
    onScoreChange?.(value);
    if (scoreProp === undefined) {
      setScoreInternal(value);
    }
    if (value >= 1) {
      setFormHint(null);
    }
  };
  const comment = commentProp ?? commentInternal;
  const setComment = (value: string) => {
    onCommentChange?.(value);
    if (commentProp === undefined) {
      setCommentInternal(value);
    }
  };

  const displayError = error ?? formHint;

  const trySubmit = () => {
    if (submitting) {
      return;
    }
    if (submitBlocked) {
      setFormHint(
        blockedHint !== undefined && blockedHint !== ""
          ? blockedHint
          : "Completa los pasos anteriores antes de enviar.",
      );
      return;
    }
    if (score < 1) {
      setFormHint("Toca las estrellas para calificar.");
      return;
    }
    setFormHint(null);
    onSubmit(score, comment);
  };

  return (
    <View style={{ marginTop: 12 }}>
      <View
        style={{
          backgroundColor: MOBILITY.surface,
          borderRadius: MOBILITY.radius.card,
          borderWidth: 1,
          borderColor: MOBILITY.border,
          paddingHorizontal: 16,
          paddingVertical: 18,
        }}
      >
        <Text
          style={{
            fontFamily: POPPINS.bold,
            fontSize: 20,
            lineHeight: 26,
            color: MOBILITY.ink,
            textAlign: "center",
          }}
        >
          {title}
        </Text>
        <Text
          style={{
            marginTop: 6,
            fontFamily: POPPINS.regular,
            fontSize: 15,
            lineHeight: 21,
            color: MOBILITY.muted,
            textAlign: "center",
          }}
        >
          {subtitle}
        </Text>

        <MobilityStarPicker score={score} onSelect={setScore} />

        <TextInput
          value={comment}
          onChangeText={setComment}
          placeholder="Comentario (opcional)"
          placeholderTextColor={MOBILITY.muted}
          multiline
          textAlignVertical="top"
          style={{
            minHeight: 88,
            paddingHorizontal: 14,
            paddingVertical: 12,
            borderRadius: MOBILITY.radius.control,
            borderWidth: 1,
            borderColor: MOBILITY.border,
            backgroundColor: MOBILITY.well,
            fontFamily: POPPINS.regular,
            fontSize: 15,
            lineHeight: 21,
            color: MOBILITY.ink,
          }}
        />
      </View>

      {displayError !== null && (
        <Text
          style={{
            marginTop: 10,
            fontFamily: POPPINS.medium,
            fontSize: 14,
            lineHeight: 20,
            color: HERCOM_COLORS.danger,
            textAlign: "center",
          }}
        >
          {displayError}
        </Text>
      )}

      {hideSubmitButton ? null : (
        <MobilityCtaButton
          style={{ marginTop: 16 }}
          label={submitting ? "Enviando…" : "Enviar valoración"}
          onPress={trySubmit}
          loading={submitting}
          disabled={submitting}
        />
      )}
    </View>
  );
}