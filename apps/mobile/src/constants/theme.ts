import { Platform, type TextStyle, type ViewStyle } from "react-native";

/** Paleta institucional Hercom — sobria, pocos acentos funcionales. */
export const HERCOM_COLORS = {
  /** Azul institucional — acento de marca en CTAs y estados activos. */
  primary: "#0B70FE",
  primaryDark: "#0959CC",
  /** Tinte de marca: badges, códigos, avatares y estados activos. */
  primarySoft: "#EEF4FE",

  white: "#FFFFFF",
  /** Lienzo de pantallas con tarjetas y menú. Mismo valor que `MOBILITY.canvas`. */
  canvas: "#F4F6F9",
  surface: "#FFFFFF",
  /** Mismo lienzo: pozos de ícono sobre tarjeta blanca, sin un gris extra. */
  surfaceMuted: "#F4F6F9",

  text: "#0B0B0C",
  textMuted: "#5E6066",
  textSecondary: "#3A3C40",

  border: "#E6E6E1",
  /** Conectores y divisores que deben verse sobre blanco (riel recojo → destino). */
  borderStrong: "#CBD5E1",
  /** Iconos y marcadores neutros secundarios (punto de destino vacío). */
  iconMuted: "#94A3B8",

  success: "#15803D",
  successSoft: "#E7F6EC",
  warning: "#B45309",
  warningSoft: "#FEF3C7",
  danger: "#C2272D",
  dangerSoft: "#FEE2E2",

  offline: "#334155",
  modeSwitch: "#0B70FE",
  mapFallback: "#E8EEF5",
} as const;

/**
 * Tokens Mobility. Forma del Figma; marca y flujo Hercom.
 * Junto con `HERCOM_COLORS` y `docs/mobility-design-system.md`.
 */
export const MOBILITY = {
  canvas: "#F4F6F9",
  ink: "#0B0B0C",
  muted: "#5E6066",
  border: "#E6E6E1",
  well: "#F4F6F9",
  surface: "#FFFFFF",
  /** Único acento interactivo: azul institucional Hercom. */
  accent: HERCOM_COLORS.primary,
  accentInk: HERCOM_COLORS.white,
  success: "#15803D",
  successSoft: "#E7F6EC",
  danger: "#C2272D",
  navBar: "#0B0B0C",
  ctaHeight: 56,
  radius: {
    card: 20,
    control: 16,
    well: 12,
    sheet: 28,
    avatar: 30,
    pill: 999,
  },
  space: {
    screen: 20,
    section: 20,
    row: 12,
  },
  type: {
    caption: 13,
    body: 15,
    bodyLg: 17,
    title: 22,
    headline: 28,
    amount: 32,
    button: 17,
  },
} as const;

/**
 * Azules por rol. Cada uno tiene un solo trabajo; no se usan hex azules sueltos.
 */
export const BLUE_ROLES = {
  action: HERCOM_COLORS.primary,
  actionPressed: HERCOM_COLORS.primaryDark,
  actionSoft: HERCOM_COLORS.primarySoft,
  onAction: HERCOM_COLORS.white,

  contrast: "#0F1E3A",
  contrastRaised: "rgba(255, 255, 255, 0.06)",
  contrastBorder: "rgba(255, 255, 255, 0.10)",
  onContrast: HERCOM_COLORS.white,
  onContrastMuted: "rgba(255, 255, 255, 0.72)",
} as const;

export type AlertLevel = "caution" | "warning" | "danger" | "critical";

export type AlertTone = {
  surface: string;
  border: string;
  text: string;
  solid: string;
  onSolid: string;
};

export const ALERT_SCALE: Record<AlertLevel, AlertTone> = {
  caution: {
    surface: "#FFFBEB",
    border: "#FDE68A",
    text: "#78350F",
    solid: "#D97706",
    onSolid: HERCOM_COLORS.white,
  },
  warning: {
    surface: "#FFF7ED",
    border: "#FED7AA",
    text: "#7C2D12",
    solid: "#EA580C",
    onSolid: HERCOM_COLORS.white,
  },
  danger: {
    surface: "#FEF2F2",
    border: "#FECACA",
    text: "#7F1D1D",
    solid: "#DC2626",
    onSolid: HERCOM_COLORS.white,
  },
  critical: {
    surface: "#FFF1F2",
    border: "#FECDD3",
    text: "#881337",
    solid: "#BE123C",
    onSolid: HERCOM_COLORS.white,
  },
};

/** Radios de mapa y hojas. Las tarjetas usan `MOBILITY.radius`. */
export const RADIUS = {
  sheet: MOBILITY.radius.sheet,
  card: MOBILITY.radius.card,
  tile: 14,
  control: MOBILITY.radius.control,
  pill: MOBILITY.radius.pill,
} as const;

export const ELEVATION: Record<"card" | "control", ViewStyle> = {
  card: Platform.select<ViewStyle>({
    ios: {
      shadowColor: HERCOM_COLORS.text,
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.08,
      shadowRadius: 14,
    },
    android: { elevation: 3 },
    default: {},
  }),
  control: Platform.select<ViewStyle>({
    ios: {
      shadowColor: HERCOM_COLORS.text,
      shadowOffset: { width: 0, height: 3 },
      shadowOpacity: 0.16,
      shadowRadius: 10,
    },
    android: { elevation: 6 },
    default: {},
  }),
};

export const ICON = {
  stroke: 1.75,
  size: { sm: 16, md: 20, lg: 24 },
} as const;

/** Escala tipográfica Mobility / Figma, marca Plus Jakarta Sans. */
export const TYPE = MOBILITY.type;

export const LINE = {
  tight: 1.25,
  normal: 1.45,
  relaxed: 1.55,
} as const;

export const TABULAR: TextStyle = {
  fontVariant: ["tabular-nums"],
};

export type AppColorScheme = "light";

export type ThemeColors = {
  base: string;
  baseElevated: string;
  surface: string;
  surfaceSunken: string;
  accent: string;
  accentDim: string;
  steel: string;
  text: string;
  textStrong: string;
  success: string;
  warning: string;
  danger: string;
  headerBg: string;
  headerText: string;
  headerMuted: string;
  onAccent: string;
  dataBandBg: string;
  dataBandText: string;
  dataBandLabel: string;
};

/** Claro — canvas Mobility + superficies blancas + CTA azul Hercom. */
export const LIGHT_COLORS: ThemeColors = {
  base: HERCOM_COLORS.canvas,
  baseElevated: HERCOM_COLORS.surface,
  surface: HERCOM_COLORS.surface,
  surfaceSunken: HERCOM_COLORS.surfaceMuted,
  accent: HERCOM_COLORS.primary,
  accentDim: HERCOM_COLORS.primaryDark,
  steel: HERCOM_COLORS.textMuted,
  text: HERCOM_COLORS.textSecondary,
  textStrong: HERCOM_COLORS.text,
  success: HERCOM_COLORS.success,
  warning: HERCOM_COLORS.warning,
  danger: HERCOM_COLORS.danger,
  headerBg: HERCOM_COLORS.canvas,
  headerText: HERCOM_COLORS.text,
  headerMuted: HERCOM_COLORS.textMuted,
  onAccent: HERCOM_COLORS.white,
  dataBandBg: HERCOM_COLORS.primarySoft,
  dataBandText: HERCOM_COLORS.text,
  dataBandLabel: HERCOM_COLORS.textSecondary,
};

/** Plus Jakarta Sans — única familia tipográfica. */
export const INTER = {
  regular: "PlusJakartaSans_400Regular",
  medium: "PlusJakartaSans_500Medium",
  semibold: "PlusJakartaSans_600SemiBold",
  bold: "PlusJakartaSans_700Bold",
  extrabold: "PlusJakartaSans_800ExtraBold",
} as const;

/** Alias legacy — todos apuntan a Plus Jakarta Sans. */
export const POPPINS = INTER;
export const ARVO = { regular: INTER.regular, bold: INTER.bold } as const;
export const MONO = {
  regular: INTER.semibold,
  medium: INTER.semibold,
  bold: INTER.bold,
} as const;
export const DISPLAY = { regular: INTER.regular, bold: INTER.bold } as const;
