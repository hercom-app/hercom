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
 * Tokens Mobility. Junto con `HERCOM_COLORS` y `docs/mobility-design-system.md`
 * son la única fuente de verdad visual de la app.
 */
export const MOBILITY = {
  canvas: "#F4F6F9",
  ink: "#0B0B0C",
  muted: "#5E6066",
  border: "#E6E6E1",
  well: "#F4F6F9",
  surface: "#FFFFFF",
  /** Único acento interactivo en tema claro: azul institucional Hercom. */
  accent: HERCOM_COLORS.primary,
  accentInk: HERCOM_COLORS.white,
  success: "#15803D",
  successSoft: "#E7F6EC",
  danger: "#C2272D",
  navBar: "#0B0B0C",
  radius: {
    card: 20,
    control: 16,
    well: 12,
    avatar: 30,
  },
} as const;

/**
 * Azules por rol. Cada uno tiene un solo trabajo; no se usan hex azules sueltos.
 *
 * - `action*`: todo lo que se toca o marca selección (CTA, flecha de destino,
 *   botones de servicios, punto de recojo, punto GPS).
 * - `contrast*`: superficie oscura NO interactiva para datos y bloques editoriales
 *   (estadísticas). Nunca se usa para botones: si es oscuro, no se toca.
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
  /** ≥ 9:1 sobre `contrast`; etiquetas y textos de apoyo. */
  onContrastMuted: "rgba(255, 255, 255, 0.72)",
} as const;

export type AlertLevel = "caution" | "warning" | "danger" | "critical";

export type AlertTone = {
  /** Fondo de la tarjeta (tinte 50). */
  surface: string;
  /** Borde hairline (tinte 200). */
  border: string;
  /** Texto principal (tono 900, ≥ 9:1 sobre `surface`). */
  text: string;
  /** Insignia del icono (tono 600–700, ≥ 3:1 con blanco). */
  solid: string;
  onSolid: string;
};

/**
 * Escala de severidad: ámbar → naranja → rojo → carmesí.
 * Ordenar siempre de menor a mayor gravedad para que el color lea como progresión.
 */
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

/** Radios de mapa y hojas. Las tarjetas Mobility usan `MOBILITY.radius` (20 / 16 / 12). */
export const RADIUS = {
  sheet: 28,
  card: 20,
  tile: 14,
  control: 14,
  pill: 999,
} as const;

/** Elevación suave; las tarjetas también llevan borde hairline `HERCOM_COLORS.border`. */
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
  /** Controles flotantes sobre el mapa: algo más marcado para separarse de calles y rótulos. */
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

/**
 * Una sola familia de iconos: Lucide (`lucide-react-native`) vía `AppIcon`.
 * El trazo es absoluto: mide `stroke` px a cualquier tamaño.
 */
export const ICON = {
  stroke: 1.75,
  size: { sm: 16, md: 20, lg: 24 },
} as const;

/**
 * ANA / Federal Standard — navy camo (base atmosférica).
 * El acento de interacción es siempre Hercom blue (#0B70FE).
 */
export const ANA = {
  aircraftWhite: "#EDECEA",
  azureBlue: "#6B84B8",
  engineGray: "#4A4C4E",
  navyBlack: "#1C1E22",
  insigniaBlue: "#1B2C4A",
  lightGray: "#B0B2B5",
  blue: "#1A4F8C",
  seaBlue: "#3A4654",
  aircraftSeaBlue: "#1A2433",
  instrumentBlack: "#0E0F11",
  navyBlue: "#3D4E5C",
  gunshipGray: "#5A5C60",
  aircraftInsigniaBlue: "#3A4554",
  strataBlue: "#163044",
  black: "#080808",
} as const;

/**
 * Escala legible — choferes y clientes mayores.
 * Inter sola; tamaños generosos (mínimo efectivo ~17 px).
 */
export const TYPE = {
  caption: 17,
  body: 19,
  bodyLg: 21,
  title: 26,
  headline: 28,
  amount: 34,
  button: 20,
} as const;

/** Interlineado cómodo para lectura prolongada. */
export const LINE = {
  tight: 1.25,
  normal: 1.45,
  relaxed: 1.55,
} as const;

/** Números alineados (tarifas, saldos) sin fuente monoespaciada. */
export const TABULAR: TextStyle = {
  fontVariant: ["tabular-nums"],
};

export type AppColorScheme = "dark" | "light";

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
  /** Barra superior navy (estilo institucional). */
  headerBg: string;
  headerText: string;
  headerMuted: string;
  /** Texto sobre botón principal (CTA). */
  onAccent: string;
  /** Banda de dato destacado (tarifa, saldo). */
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

/** CTA principal en oscuro (referencia Yango). */
export const YANGO_DARK_PRIMARY = "#F5C518";

/** Oscuro — fondo negro, CTA amarillo, texto CTA blanco. */
export const DARK_COLORS: ThemeColors = {
  base: "#0A0A0A",
  baseElevated: "#141414",
  surface: "#1A1A1A",
  surfaceSunken: "#0F0F0F",
  accent: YANGO_DARK_PRIMARY,
  accentDim: "#D4A812",
  steel: "#9CA3AF",
  text: "#D1D5DB",
  textStrong: "#FFFFFF",
  success: "#3DDC84",
  warning: "#FFB020",
  danger: "#FF4D4D",
  headerBg: "#0A0A0A",
  headerText: "#FFFFFF",
  headerMuted: "rgba(255, 255, 255, 0.65)",
  onAccent: "#FFFFFF",
  dataBandBg: "#1F1F1F",
  dataBandText: "#FFFFFF",
  dataBandLabel: "#9CA3AF",
};

/** Tokens vivos: `applyColorScheme` los muta para que la app se re-pinte. */
export const TACTICAL_COLORS: ThemeColors = { ...LIGHT_COLORS };

export let TACTICAL_BORDER = "rgba(27, 44, 74, 0.14)";
export let TACTICAL_BORDER_SOFT = "rgba(27, 44, 74, 0.08)";
export let TACTICAL_GRID_LINE = "rgba(27, 44, 74, 0.04)";

/** Radios redondeados — cards tipo transport app. */
export const TACTICAL_RADIUS = {
  sharp: 12,
  panel: 16,
} as const;

/** Radios patrón Uber — bottom sheet, FABs, chips. */
export const UBER_RADIUS = {
  sheet: 28,
  card: 16,
  pill: 24,
  button: 12,
} as const;

/** Sin glow neón en botones. */
export const TACTICAL_GLOW = {
  shadowColor: "transparent",
  shadowOpacity: 0,
  shadowRadius: 0,
  shadowOffset: { width: 0, height: 0 },
  elevation: 0,
};

/** Inter — única familia tipográfica (cuerpo, títulos, montos). */
export const INTER = {
  regular: "Inter_400Regular",
  medium: "Inter_500Medium",
  semibold: "Inter_600SemiBold",
  bold: "Inter_700Bold",
} as const;

/** Alias legacy — todos apuntan a Inter. */
export const POPPINS = INTER;
export const ARVO = { regular: INTER.regular, bold: INTER.bold } as const;
export const MONO = {
  regular: INTER.semibold,
  medium: INTER.semibold,
  bold: INTER.bold,
} as const;
export const DISPLAY = { regular: INTER.regular, bold: INTER.bold } as const;

const DARK_CHROME = {
  border: "rgba(255, 255, 255, 0.12)",
  borderSoft: "rgba(255, 255, 255, 0.08)",
  gridLine: "rgba(255, 255, 255, 0.04)",
  glowColor: "transparent",
  glowOpacity: 0,
} as const;

const LIGHT_CHROME = {
  border: "rgba(27, 44, 74, 0.14)",
  borderSoft: "rgba(27, 44, 74, 0.08)",
  gridLine: "rgba(27, 44, 74, 0.04)",
  glowColor: "transparent",
  glowOpacity: 0,
} as const;

export function applyColorScheme(scheme: AppColorScheme): void {
  const next = scheme === "light" ? LIGHT_COLORS : DARK_COLORS;
  const chrome = scheme === "light" ? LIGHT_CHROME : DARK_CHROME;
  Object.assign(TACTICAL_COLORS, next);
  TACTICAL_BORDER = chrome.border;
  TACTICAL_BORDER_SOFT = chrome.borderSoft;
  TACTICAL_GRID_LINE = chrome.gridLine;
  TACTICAL_GLOW.shadowColor = chrome.glowColor;
  TACTICAL_GLOW.shadowOpacity = chrome.glowOpacity;
  TACTICAL_GLOW.elevation = 0;
}

applyColorScheme("light");

export { DARK_COLORS as TACTICAL_DARK_COLORS };
