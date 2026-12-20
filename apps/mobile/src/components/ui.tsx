import type { ReactNode } from "react";
import {
  ActivityIndicator,
  Pressable,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  type StyleProp,
  type TextInputProps,
  type ViewStyle,
} from "react-native";
import { useAppTheme } from "../contexts/ThemeContext";
import {
  ELEVATION,
  HERCOM_COLORS,
  MOBILITY,
  POPPINS,
  TACTICAL_BORDER,
  TACTICAL_COLORS,
  TACTICAL_RADIUS,
  TYPE,
  UBER_RADIUS,
} from "../constants/theme";

/**
 * Primitivos base — navy camo + azul Hercom, estilo Field Service.
 */

export const CARD_SHADOW = {
  shadowColor: "#0F172A",
  shadowOpacity: 0.06,
  shadowRadius: 8,
  shadowOffset: { width: 0, height: 2 },
  elevation: 1,
} as const;

export const SHEET_SHADOW = {
  shadowColor: "#0F172A",
  shadowOpacity: 0.12,
  shadowRadius: 16,
  shadowOffset: { width: 0, height: -4 },
  elevation: 8,
} as const;

export const FILLED_INPUT_CLASS = "px-4 py-4 text-xl";

export function getFilledInputStyle() {
  return {
    backgroundColor: TACTICAL_COLORS.surface,
    borderRadius: TACTICAL_RADIUS.sharp,
    borderWidth: 1,
    borderColor: TACTICAL_BORDER,
    color: TACTICAL_COLORS.textStrong,
    fontFamily: POPPINS.regular,
  };
}

/** @deprecated Usa getFilledInputStyle() — el valor estático no sigue el tema. */
export const FILLED_INPUT_STYLE = {
  backgroundColor: "#FFFFFF",
  borderRadius: TACTICAL_RADIUS.sharp,
  borderWidth: 1,
  borderColor: "rgba(27, 44, 74, 0.14)",
  color: "#0F172A",
  fontFamily: POPPINS.regular,
};

type UiButtonProps = {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
  variant?: "primary" | "secondary" | "ghost";
  size?: "lg" | "md";
  /** Ícono blanco a la izquierda del texto. Solo en el CTA primario. */
  leading?: "plus" | "arrow";
};

export function UiButton({
  label,
  onPress,
  disabled = false,
  loading = false,
  variant = "primary",
  size = "lg",
  leading,
}: UiButtonProps) {
  const { colors } = useAppTheme();
  const isPrimary = variant === "primary";
  const isGhost = variant === "ghost";
  const background = isPrimary
    ? colors.accent
    : variant === "secondary"
      ? colors.surface
      : "transparent";
  const borderColor = isGhost ? "transparent" : colors.accent;
  const labelColor = isPrimary ? colors.onAccent : colors.accent;
  const minHeight = size === "lg" ? 56 : 52;
  const pressed = !disabled && !loading;

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      accessibilityRole="button"
      style={({ pressed: isPressed }) => [
        {
          minHeight,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
          paddingHorizontal: 16,
          backgroundColor: background,
          borderRadius: isPrimary ? UBER_RADIUS.button : TACTICAL_RADIUS.panel,
          borderWidth: isPrimary || isGhost ? 0 : 1.5,
          borderColor,
          opacity: disabled || loading ? 0.45 : isPrimary && isPressed ? 0.85 : 1,
          transform:
            isPrimary && pressed && isPressed ? [{ scale: 0.98 }] : undefined,
        },
        isPrimary ? ELEVATION.card : null,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={labelColor} />
      ) : (
        <>
          {isPrimary && leading !== undefined ? (
            <Text
              style={{
                marginRight: 8,
                fontFamily: POPPINS.bold,
                fontSize: 20,
                lineHeight: 24,
                color: labelColor,
              }}
            >
              {leading === "plus" ? "+" : "→"}
            </Text>
          ) : null}
          <Text
            style={{
              fontFamily: POPPINS.bold,
              fontSize: size === "lg" ? TYPE.button : TYPE.bodyLg,
              color: labelColor,
            }}
          >
            {label}
          </Text>
        </>
      )}
    </Pressable>
  );
}

type UiCardProps = {
  children: ReactNode;
  className?: string;
  style?: StyleProp<ViewStyle>;
};

export function UiCard({ children, className = "", style }: UiCardProps) {
  const { colors, border, scheme } = useAppTheme();
  return (
    <View
      className={`p-5 ${className}`.trim()}
      style={[
        {
          backgroundColor: colors.surface,
          borderRadius: TACTICAL_RADIUS.panel,
          borderWidth: 1,
          borderColor: border,
        },
        scheme === "light" ? CARD_SHADOW : null,
        style,
      ]}
    >
      {children}
    </View>
  );
}

type UiChipProps = {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  invalid?: boolean;
  appearance?: "default" | "account";
};

export function UiChip({
  label,
  selected = false,
  onPress,
  invalid = false,
  appearance = "default",
}: UiChipProps) {
  const { colors, border } = useAppTheme();
  const account = appearance === "account";
  const body = (
    <View
      className="px-3.5 py-2"
      style={{
        borderRadius: account ? MOBILITY.radius.control : TACTICAL_RADIUS.sharp,
        borderWidth: invalid ? 2 : 1,
        borderColor: invalid
          ? colors.danger
          : selected
            ? account
              ? MOBILITY.accent
              : colors.accent
            : account
              ? MOBILITY.border
              : border,
        backgroundColor: selected
          ? account
            ? "#EEF4FE"
            : `${colors.accent}18`
          : account
            ? MOBILITY.surface
            : colors.surface,
      }}
    >
      <Text
        style={{
          fontFamily: POPPINS.semibold,
          fontSize: account ? 14 : TYPE.caption,
          color: selected
            ? account
              ? MOBILITY.accent
              : colors.accent
            : account
              ? MOBILITY.ink
              : colors.steel,
        }}
      >
        {label}
      </Text>
    </View>
  );
  if (onPress === undefined) {
    return body;
  }
  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.8}>
      {body}
    </TouchableOpacity>
  );
}

type UiBadgeProps = {
  count: number;
};

export function UiBadge({ count }: UiBadgeProps) {
  const { colors } = useAppTheme();
  if (count <= 0) {
    return null;
  }
  return (
    <View
      className="min-w-[20px] items-center px-1.5 py-0.5"
      style={{
        backgroundColor: colors.accent,
        borderRadius: TACTICAL_RADIUS.sharp,
      }}
    >
      <Text
        style={{
          fontFamily: POPPINS.bold,
          fontSize: TYPE.caption,
          color: colors.onAccent,
        }}
      >
        {count > 99 ? "99+" : String(count)}
      </Text>
    </View>
  );
}

type UiInputProps = TextInputProps & {
  className?: string;
  invalid?: boolean;
  appearance?: "default" | "account";
};

export function UiInput({
  className = "",
  style,
  invalid = false,
  appearance = "default",
  ...props
}: UiInputProps) {
  const { colors, border } = useAppTheme();
  if (appearance === "account") {
    return (
      <TextInput
        placeholderTextColor={HERCOM_COLORS.iconMuted}
        {...props}
        style={[
          {
            backgroundColor: HERCOM_COLORS.surfaceMuted,
            borderRadius: MOBILITY.radius.control,
            borderWidth: invalid ? 2 : 1,
            borderColor: invalid ? MOBILITY.danger : HERCOM_COLORS.border,
            paddingHorizontal: 14,
            paddingVertical: 12,
            fontFamily: POPPINS.medium,
            fontSize: 16,
            color: HERCOM_COLORS.text,
          },
          style,
        ]}
      />
    );
  }
  return (
    <TextInput
      placeholderTextColor={colors.steel}
      {...props}
      className={`${FILLED_INPUT_CLASS} ${className}`.trim()}
      style={[
        {
          backgroundColor: colors.surface,
          borderRadius: TACTICAL_RADIUS.sharp,
          borderWidth: invalid ? 2 : 1,
          borderColor: invalid ? colors.danger : border,
          color: colors.textStrong,
          fontFamily: POPPINS.regular,
          fontSize: TYPE.bodyLg,
        },
        style,
      ]}
    />
  );
}

type UiFieldErrorProps = {
  message: string | null | undefined;
  visible?: boolean;
  className?: string;
};

/** Mensaje de error debajo del campo (patrón Material / apps ride-hailing). */
export function UiFieldError({
  message,
  visible = true,
  className = "",
}: UiFieldErrorProps) {
  const { colors } = useAppTheme();
  if (!visible || message === null || message === undefined || message === "") {
    return null;
  }
  return (
    <Text
      accessible
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
      className={`mt-1.5 ${className}`.trim()}
      style={{
        fontFamily: POPPINS.medium,
        fontSize: TYPE.caption,
        color: colors.danger,
        lineHeight: 18,
      }}
    >
      {message}
    </Text>
  );
}

export function UiEmpty({
  title,
  subtitle,
}: {
  title: string;
  subtitle?: string;
}) {
  const { colors, borderSoft } = useAppTheme();
  return (
    <View
      className="items-center px-4 py-8"
      style={{
        borderWidth: 1,
        borderColor: borderSoft,
        borderStyle: "dashed",
        borderRadius: TACTICAL_RADIUS.panel,
      }}
    >
      <Text
        className="text-center"
        style={{
          fontFamily: POPPINS.semibold,
          fontSize: TYPE.body,
          color: colors.text,
        }}
      >
        {title}
      </Text>
      {subtitle !== undefined && subtitle !== "" && (
        <Text
          className="mt-1.5 text-center"
          style={{
            fontFamily: POPPINS.regular,
            fontSize: TYPE.caption,
            lineHeight: 22,
            color: colors.steel,
          }}
        >
          {subtitle}
        </Text>
      )}
    </View>
  );
}
