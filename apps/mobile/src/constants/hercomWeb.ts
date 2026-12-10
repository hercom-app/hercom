/** Sitio comercial y enlaces públicos (campañas, servicios, mapa en vivo). */
export const HERCOM_WEB_BASE_URL =
  process.env.EXPO_PUBLIC_LIVE_SHARE_BASE_URL?.replace(/\/$/, "") ??
  "https://hercom.pe";