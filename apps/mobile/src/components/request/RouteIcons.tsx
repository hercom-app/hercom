import {
  ArrowRight,
  Briefcase,
  ChevronRight,
  Clock,
  Ellipsis,
  House,
  MapPin,
  MapPinned,
  Search,
  Star,
  UserRound,
  X,
} from "lucide-react-native";
import { BLUE_ROLES, HERCOM_COLORS } from "../../constants/theme";
import { AppIcon } from "../icons/AppIcon";

type GlyphProps = {
  size?: number;
  color?: string;
};

export function PersonGlyph({ size = 22, color = HERCOM_COLORS.text }: GlyphProps) {
  return <AppIcon icon={UserRound} size={size} color={color} />;
}

export function SearchGlyph({ size = 22, color = HERCOM_COLORS.text }: GlyphProps) {
  return <AppIcon icon={Search} size={size} color={color} />;
}

export function CloseGlyph({ size = 18, color = HERCOM_COLORS.textMuted }: GlyphProps) {
  return <AppIcon icon={X} size={size} color={color} />;
}

/** Elegir en mapa. */
export function MapGlyph({ size = 22, color = BLUE_ROLES.action }: GlyphProps) {
  return <AppIcon icon={MapPinned} size={size} color={color} />;
}

export function HomeGlyph({ size = 20, color = HERCOM_COLORS.text }: GlyphProps) {
  return <AppIcon icon={House} size={size} color={color} />;
}

export function WorkGlyph({ size = 20, color = HERCOM_COLORS.text }: GlyphProps) {
  return <AppIcon icon={Briefcase} size={size} color={color} />;
}

/** Destinos recientes. */
export function ClockGlyph({ size = 20, color = HERCOM_COLORS.text }: GlyphProps) {
  return <AppIcon icon={Clock} size={size} color={color} />;
}

export function PinGlyph({ size = 20, color = HERCOM_COLORS.text }: GlyphProps) {
  return <AppIcon icon={MapPin} size={size} color={color} />;
}

export function StarGlyph({
  size = 20,
  color = HERCOM_COLORS.text,
  filled = false,
}: GlyphProps & { filled?: boolean }) {
  return <AppIcon icon={Star} size={size} color={color} filled={filled} />;
}

export function ArrowRightGlyph({ size = 20, color = BLUE_ROLES.onAction }: GlyphProps) {
  return <AppIcon icon={ArrowRight} size={size} color={color} />;
}

export function DotsGlyph({ size = 20, color = HERCOM_COLORS.text }: GlyphProps) {
  return <AppIcon icon={Ellipsis} size={size} color={color} />;
}

export function ChevronRightGlyph({ size = 18, color = HERCOM_COLORS.text }: GlyphProps) {
  return <AppIcon icon={ChevronRight} size={size} color={color} />;
}
