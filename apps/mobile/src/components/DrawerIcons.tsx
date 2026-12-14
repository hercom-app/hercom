import {
  Ambulance,
  Banknote,
  Bell,
  Car,
  Flame,
  ChevronRight,
  ClipboardList,
  Clock,
  CreditCard,
  LogOut,
  MapPin,
  MessageSquare,
  Navigation,
  Pencil,
  Phone,
  ScrollText,
  Settings,
  Share2,
  Shield,
  ShieldKeyhole,
  SquarePlus,
  TrendingUp,
  UserRound,
  Wallet,
  X,
  type LucideIcon,
} from "lucide-react-native";
import { TACTICAL_COLORS } from "../constants/theme";
import { AppIcon } from "./icons/AppIcon";

export type DrawerIconName =
  | "mapPin"
  | "clock"
  | "bell"
  | "chat"
  | "shield"
  | "gear"
  | "car"
  | "clipboard"
  | "wallet"
  | "trend"
  | "card"
  | "logout"
  | "close"
  | "navigate"
  | "list"
  | "user"
  | "phone"
  | "share"
  | "key"
  | "medical"
  | "flame"
  | "ambulance"
  | "chevron"
  | "edit"
  | "bill";

const DRAWER_ICONS: Record<DrawerIconName, LucideIcon> = {
  mapPin: MapPin,
  clock: Clock,
  bell: Bell,
  chat: MessageSquare,
  shield: Shield,
  gear: Settings,
  car: Car,
  clipboard: ClipboardList,
  wallet: Wallet,
  trend: TrendingUp,
  card: CreditCard,
  logout: LogOut,
  close: X,
  navigate: Navigation,
  list: ScrollText,
  user: UserRound,
  phone: Phone,
  share: Share2,
  key: ShieldKeyhole,
  medical: SquarePlus,
  flame: Flame,
  ambulance: Ambulance,
  chevron: ChevronRight,
  edit: Pencil,
  bill: Banknote,
};

type DrawerIconProps = {
  name: DrawerIconName;
  selected?: boolean;
  /** Fuerza el color del trazo (ignora `selected`). */
  color?: string;
  size?: number;
};

/** Iconos de menú y acciones; misma familia Lucide que `AppIcon`. */
export function DrawerIcon({
  name,
  selected = false,
  color,
  size = 22,
}: DrawerIconProps) {
  const stroke = color ?? (selected ? TACTICAL_COLORS.accent : TACTICAL_COLORS.steel);
  // Cerrar y chevron son glifos de apoyo: más pequeños que el icono de fila.
  const glyphSize = (name === "close" || name === "chevron") && size === 22 ? 18 : size;
  return <AppIcon icon={DRAWER_ICONS[name]} size={glyphSize} color={stroke} />;
}
