import { ActivityIndicator, Text, TouchableOpacity, type StyleProp, type ViewStyle } from "react-native";
import { HERCOM_COLORS, MOBILITY, POPPINS } from "../constants/theme";

type MobilityCtaButtonProps = {
  label: string;
  onPress: () => void;
  loading?: boolean;
  /** Solo bloquea interacción (p. ej. envío en curso), sin atenuar el botón. */
  disabled?: boolean;
  /** `secondary` es el par del azul: mismo alto y radio, fondo blanco. */
  variant?: "primary" | "secondary";
  style?: StyleProp<ViewStyle>;
};

/** CTA azul Hercom siempre legible — no depende del tema oscuro ni de opacity global. */
export function MobilityCtaButton({
  label,
  onPress,
  loading = false,
  disabled = false,
  variant = "primary",
  style,
}: MobilityCtaButtonProps) {
  const blocked = disabled || loading;
  const secondary = variant === "secondary";

  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={blocked}
      activeOpacity={0.88}
      accessibilityRole="button"
      style={[
        {
          alignSelf: "stretch",
          width: "100%",
          minHeight: 56,
          borderRadius: MOBILITY.radius.control,
          backgroundColor: secondary
            ? MOBILITY.surface
            : blocked
              ? HERCOM_COLORS.primaryDark
              : HERCOM_COLORS.primary,
          borderWidth: secondary ? 1.5 : 0,
          borderColor: secondary ? MOBILITY.border : HERCOM_COLORS.primary,
          alignItems: "center",
          justifyContent: "center",
          paddingHorizontal: 20,
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={secondary ? HERCOM_COLORS.primary : HERCOM_COLORS.white} />
      ) : (
        <Text
          style={{
            fontFamily: POPPINS.bold,
            fontSize: 17,
            lineHeight: 22,
            color: secondary ? MOBILITY.ink : HERCOM_COLORS.white,
            letterSpacing: 0.2,
          }}
        >
          {label}
        </Text>
      )}
    </TouchableOpacity>
  );
}