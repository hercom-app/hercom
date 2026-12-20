import { useEffect, useState } from "react";
import { Text, TextInput, TouchableOpacity, View } from "react-native";
import { useMutation, useQuery } from "convex/react";
import { api } from "@proyecto/backend";
import type { Id } from "@proyecto/backend/dataModel";
import { MobilityCtaButton } from "./MobilityCtaButton";
import { MobilityStarPicker } from "./MobilityStarRating";
import { HERCOM_COLORS, MOBILITY, POPPINS } from "../constants/theme";

const MAX_TAGS = 6;

type RateServiceStarsProps = {
  submitting: boolean;
  error: string | null;
  onSubmit: (score: number, comment: string, tagIds: Id<"ratingTags">[]) => void;
  /** `driver`: el cliente valora al chofer. `client`: el chofer valora al cliente. */
  audience: "driver" | "client";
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
  tagIds?: Id<"ratingTags">[];
  onTagIdsChange?: (tagIds: Id<"ratingTags">[]) => void;
};

export function RateServiceStars({
  submitting,
  error,
  onSubmit,
  audience,
  title = "¿Cómo estuvo el servicio?",
  subtitle = "Tu valoración queda en el perfil del chofer.",
  submitBlocked = false,
  blockedHint,
  hideSubmitButton = false,
  score: scoreProp,
  onScoreChange,
  comment: commentProp,
  onCommentChange,
  tagIds: tagIdsProp,
  onTagIdsChange,
}: RateServiceStarsProps) {
  const tags = useQuery(api.ratingTags.listActive, { audience });
  const ensureDefaults = useMutation(api.ratingTags.ensureDefaults);
  const [scoreInternal, setScoreInternal] = useState(0);
  const [commentInternal, setCommentInternal] = useState("");
  const [tagIdsInternal, setTagIdsInternal] = useState<Id<"ratingTags">[]>([]);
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
  const tagIds = tagIdsProp ?? tagIdsInternal;
  const setTagIds = (value: Id<"ratingTags">[]) => {
    onTagIdsChange?.(value);
    if (tagIdsProp === undefined) {
      setTagIdsInternal(value);
    }
  };

  useEffect(() => {
    void ensureDefaults({}).catch(() => {
      // Si el maestro aún no está en el servidor, la valoración sigue con estrellas.
    });
  }, [ensureDefaults]);

  const displayError = error ?? formHint;
  const positiveTags = (tags ?? []).filter((tag) => tag.tone === "positive");
  const negativeTags = (tags ?? []).filter((tag) => tag.tone === "negative");
  const showNegativeFirst = score > 0 && score <= 2;

  const toggleTag = (tagId: Id<"ratingTags">) => {
    if (tagIds.includes(tagId)) {
      setTagIds(tagIds.filter((id) => id !== tagId));
      return;
    }
    if (tagIds.length >= MAX_TAGS) {
      setFormHint(`Puedes marcar hasta ${MAX_TAGS} comentarios.`);
      return;
    }
    setFormHint(null);
    setTagIds([...tagIds, tagId]);
  };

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
    onSubmit(score, comment, tagIds);
  };

  const renderGroup = (
    heading: string,
    items: { _id: Id<"ratingTags">; label: string }[],
  ) => {
    if (items.length === 0) {
      return null;
    }
    return (
      <View style={{ marginBottom: 12 }}>
        <Text
          style={{
            marginBottom: 8,
            fontFamily: POPPINS.medium,
            fontSize: 13,
            lineHeight: 18,
            color: MOBILITY.muted,
          }}
        >
          {heading}
        </Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
          {items.map((tag) => {
            const selected = tagIds.includes(tag._id);
            return (
              <TouchableOpacity
                key={tag._id}
                onPress={() => toggleTag(tag._id)}
                activeOpacity={0.8}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                accessibilityLabel={tag.label}
                style={{
                  paddingHorizontal: 12,
                  paddingVertical: 8,
                  borderRadius: 999,
                  borderWidth: 1,
                  borderColor: selected ? HERCOM_COLORS.primary : MOBILITY.border,
                  backgroundColor: selected
                    ? HERCOM_COLORS.primarySoft
                    : MOBILITY.well,
                }}
              >
                <Text
                  style={{
                    fontFamily: selected ? POPPINS.medium : POPPINS.regular,
                    fontSize: 13,
                    lineHeight: 18,
                    color: selected ? HERCOM_COLORS.primaryDark : MOBILITY.ink,
                  }}
                >
                  {tag.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>
    );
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

        {showNegativeFirst ? (
          <>
            {renderGroup("Qué hay que revisar", negativeTags)}
            {renderGroup("Qué destacas", positiveTags)}
          </>
        ) : (
          <>
            {renderGroup("Qué destacas", positiveTags)}
            {renderGroup("Qué hay que revisar", negativeTags)}
          </>
        )}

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
