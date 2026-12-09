import type { ReactNode } from "react";
import { TouchableOpacity, type StyleProp, type ViewStyle } from "react-native";
import { ELEVATION, HERCOM_COLORS } from "../../constants/theme";

/** Tamaño único de los controles sobre el mapa (menú, auxilio, volver). */
export const MAP_CONTROL_SIZE = 48;

type FloatingCircleButtonProps = {
  onPress: () => void;
  children: ReactNode;
  accessibilityLabel: string;
  size?: number;
  style?: StyleProp<ViewStyle>;
};

/**
 * Control circular blanco sobre el mapa. El borde hairline + sombra `control`
 * lo separan de calles y rótulos claros del mapa.
 */
export function FloatingCircleButton({
  onPress,
  children,
  accessibilityLabel,
  size = MAP_CONTROL_SIZE,
  style,
}: FloatingCircleButtonProps) {
  return (
    <TouchableOpacity
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      activeOpacity={0.85}
      style={[
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: HERCOM_COLORS.white,
          borderWidth: 1,
          borderColor: HERCOM_COLORS.border,
          alignItems: "center",
          justifyContent: "center",
        },
        ELEVATION.control,
        style,
      ]}
    >
      {children}
    </TouchableOpacity>
  );
}
