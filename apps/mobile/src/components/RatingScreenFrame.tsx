import { useEffect, useState, type ReactNode } from "react";
import { Keyboard, Platform, Pressable, ScrollView, Text, View } from "react-native";
import { initialWindowMetrics, useSafeAreaInsets } from "react-native-safe-area-context";
import { MobilityCtaButton } from "./MobilityCtaButton";
import { HERCOM_COLORS, MOBILITY, POPPINS } from "../constants/theme";

type RatingNotice = {
  text: string;
  tone: "danger" | "muted";
};

type RatingScreenFrameProps = {
  title: string;
  children: ReactNode;
  submitting: boolean;
  onSubmit: () => void;
  notice?: RatingNotice | null;
  onSkip?: () => void;
};

/**
 * Misma cáscara para el cierre del viaje: el formulario scrollea y
 * «Enviar valoración» queda fijo al pie, por encima del teclado.
 */
export function RatingScreenFrame({
  title,
  children,
  submitting,
  onSubmit,
  notice = null,
  onSkip,
}: RatingScreenFrameProps) {
  const insets = useSafeAreaInsets();
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const topGap = Math.max(insets.top, initialWindowMetrics?.insets.top ?? 0);
  const bottomGap = Math.max(
    insets.bottom,
    initialWindowMetrics?.insets.bottom ?? 0,
    Platform.OS === "android" ? 28 : 12,
  );

  useEffect(() => {
    const showEvent = Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow";
    const hideEvent = Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide";
    const showSub = Keyboard.addListener(showEvent, (event) => {
      setKeyboardHeight(event.endCoordinates.height);
    });
    const hideSub = Keyboard.addListener(hideEvent, () => {
      setKeyboardHeight(0);
    });
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  return (
    <View
      style={{
        flex: 1,
        backgroundColor: MOBILITY.canvas,
        paddingTop: topGap,
        paddingBottom: keyboardHeight,
      }}
    >
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingTop: 12,
          paddingBottom: 16,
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
            marginBottom: 16,
          }}
        >
          {title}
        </Text>
        {children}
      </ScrollView>

      <View
        style={{
          paddingHorizontal: 20,
          paddingTop: 12,
          paddingBottom: keyboardHeight > 0 ? 12 : bottomGap,
          borderTopWidth: 1,
          borderTopColor: MOBILITY.border,
          backgroundColor: MOBILITY.surface,
        }}
      >
        {notice !== null && (
          <Text
            style={{
              marginBottom: 8,
              fontFamily: POPPINS.medium,
              fontSize: 14,
              lineHeight: 20,
              color: notice.tone === "danger" ? HERCOM_COLORS.danger : MOBILITY.muted,
              textAlign: "center",
            }}
          >
            {notice.text}
          </Text>
        )}
        <MobilityCtaButton
          label={submitting ? "Enviando…" : "Enviar valoración"}
          onPress={onSubmit}
          loading={submitting}
          disabled={submitting}
        />
        {onSkip !== undefined && (
          <Pressable
            onPress={onSkip}
            disabled={submitting}
            accessibilityRole="button"
            accessibilityLabel="Continuar sin calificar"
            style={{
              marginTop: 12,
              minHeight: 52,
              borderRadius: MOBILITY.radius.control,
              borderWidth: 1.5,
              borderColor: HERCOM_COLORS.primary,
              backgroundColor: HERCOM_COLORS.white,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Text
              style={{
                fontFamily: POPPINS.semibold,
                fontSize: 16,
                lineHeight: 22,
                color: HERCOM_COLORS.primary,
              }}
            >
              Continuar sin calificar
            </Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}
