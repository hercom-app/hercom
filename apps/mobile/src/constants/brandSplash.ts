import { HERCOM_COLORS } from "./theme";
import { PASSENGER_INICIO_FIGMA } from "./passengerAuthFigma";

/**
 * Mismo tamaño que el logo de inicio de sesión (Figma) y `expo-splash-screen` (`imageWidth`).
 */
export const BRAND_SPLASH_MARK = {
  width: PASSENGER_INICIO_FIGMA.logoWidth,
  height: PASSENGER_INICIO_FIGMA.logoHeight,
} as const;

export const BRAND_SPLASH_BACKGROUND = HERCOM_COLORS.primary;