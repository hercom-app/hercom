import type { LucideIcon } from "lucide-react-native";
import { HERCOM_COLORS, ICON } from "../../constants/theme";

type AppIconProps = {
  icon: LucideIcon;
  size?: number;
  color?: string;
  /** Rellena la silueta con el mismo color (estrella guardada, etc.). */
  filled?: boolean;
};

/** Único punto de entrada para iconos: Lucide con trazo absoluto `ICON.stroke`. */
export function AppIcon({
  icon: Icon,
  size = ICON.size.md,
  color = HERCOM_COLORS.text,
  filled = false,
}: AppIconProps) {
  return (
    <Icon
      size={size}
      color={color}
      strokeWidth={ICON.stroke}
      absoluteStrokeWidth
      fill={filled ? color : "none"}
    />
  );
}
