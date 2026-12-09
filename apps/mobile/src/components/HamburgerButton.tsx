import { TouchableOpacity } from "react-native";
import { Menu } from "lucide-react-native";
import { useAppTheme } from "../contexts/ThemeContext";
import {
  HERCOM_COLORS,
  ICON,
  TACTICAL_BORDER,
  TACTICAL_RADIUS,
} from "../constants/theme";
import { AppIcon } from "./icons/AppIcon";
import { FloatingCircleButton } from "./uber/FloatingCircleButton";

type HamburgerButtonProps = {
  onPress: () => void;
  /** `navy` = icono blanco sobre cabecera; `tactical` = sobre canvas; `light` = control flotante sobre mapa. */
  variant?: "light" | "tactical" | "navy";
};

export function HamburgerButton({
  onPress,
  variant = "tactical",
}: HamburgerButtonProps) {
  const { colors } = useAppTheme();

  if (variant === "light") {
    return (
      <FloatingCircleButton onPress={onPress} accessibilityLabel="Abrir menú">
        <AppIcon icon={Menu} size={ICON.size.lg} color={HERCOM_COLORS.text} />
      </FloatingCircleButton>
    );
  }

  if (variant === "navy") {
    return (
      <TouchableOpacity
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel="Abrir menú"
        activeOpacity={0.75}
        className="h-11 w-11 items-center justify-center"
      >
        <AppIcon icon={Menu} size={ICON.size.lg} color={HERCOM_COLORS.white} />
      </TouchableOpacity>
    );
  }

  return (
    <TouchableOpacity
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel="Abrir menú"
      activeOpacity={0.75}
      className="h-11 w-11 items-center justify-center"
      style={{
        backgroundColor: colors.surface,
        borderRadius: TACTICAL_RADIUS.sharp,
        borderWidth: 1,
        borderColor: TACTICAL_BORDER,
      }}
    >
      <AppIcon icon={Menu} size={ICON.size.lg} color={colors.accent} />
    </TouchableOpacity>
  );
}
