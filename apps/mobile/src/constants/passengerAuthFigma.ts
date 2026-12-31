/** Tokens medidos del frame Figma Onboard 1 (`1:963`), sección inicio de sesión. */
export const PASSENGER_AUTH_FIGMA = {
  designWidth: 390,
  designHeight: 844,
  canvas: "#F5F5F2",
  heroFill: "#EFF6FF",
  heroRadius: 32,
  heroX: 20,
  heroY: 110,
  heroWidth: 350,
  heroHeight: 360,
  heroImageSize: 300,
  skipY: 60,
  contentX: 24,
  contentY: 500,
  contentWidth: 342,
  dotGap: 6,
  dotActiveWidth: 24,
  dotActiveHeight: 8,
  dotInactiveSize: 8,
  dotActive: "#0B0B0C",
  dotInactive: "#CFD0CA",
  ink: "#0B0B0C",
  body: "#5E6066",
  titleSize: 28,
  titleLineHeight: 34,
  titleTracking: -0.56,
  titlePaddingTop: 20,
  bodySize: 15,
  bodyLineHeight: 22,
  bodyPaddingTop: 8,
  ctaX: 20,
  ctaY: 750,
  ctaWidth: 350,
  ctaHeight: 54,
  ctaRadius: 16,
  ctaFill: "#305CDE",
  ctaLabelSize: 15,
  ctaOnDark: "#FFFFFF",
  skipLabelSize: 14,
} as const;

/** Solo flujo inicio de sesión (Figma Passenger). No usar MOBILITY.canvas ni HERCOM_COLORS.primary aquí. */

export function scalePassengerAuth(value: number, screenWidth: number): number {
  return (value / PASSENGER_AUTH_FIGMA.designWidth) * screenWidth;
}