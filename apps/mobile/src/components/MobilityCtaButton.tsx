import { ActivityIndicator, Pressable, Text, type StyleProp, type ViewStyle } from "react-native";
import { ELEVATION, HERCOM_COLORS, MOBILITY, POPPINS } from "../constants/theme";

type MobilityCtaButtonProps = {
  label: string;
  onPress: () => void;
  loading?: boolean;
  /** Solo bloquea interacción (p. ej. envío en curso), sin atenuar el botón. */
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
};

/** CTA azul Hercom siempre legible — no depende del tema oscuro ni de opacity global. */
export function MobilityCtaButton({
  label,
  onPress,
  loading = false,
  disabled = false,
  style,
}: MobilityCtaButtonProps) {
  const blocked = disabled || loading;

  return (
    <Pressable
      onPress={onPress}
      disabled={blocked}
      accessibilityRole="button"
      style={({ pressed }) => [
        {
          minHeight: 56,
          borderRadius: MOBILITY.radius.control,
          backgroundColor: blocked ? HERCOM_COLORS.primaryDark : HERCOM_COLORS.primary,
          alignItems: "center",
          justifyContent: "center",
          paddingHorizontal: 20,
          opacity: pressed && !blocked ? 0.92 : 1,
          transform: pressed && !blocked ? [{ scale: 0.99 }] : undefined,
        },
        ELEVATION.control,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={HERCOM_COLORS.white} />
      ) : (
        <Text
          style={{
            fontFamily: POPPINS.bold,
            fontSize: 17,
            lineHeight: 22,
            color: HERCOM_COLORS.white,
            letterSpacing: 0.2,
          }}
        >
          {label}
        </Text>
      )}
    </Pressable>
  );
}