import { HERCOM_WEB_BASE_URL } from "../constants/hercomWeb";

/**
 * URL pública para compartir un viaje en la web comercial.
 */
export function buildLiveShareUrl(token: string): string {
  return `${HERCOM_WEB_BASE_URL}/live/${token}`;
}

export function buildLiveShareMessage(token: string): string {
  const webUrl = buildLiveShareUrl(token);
  const deepLink = `choferes://live/${token}`;
  return (
    `Sigue el viaje Hercom en vivo:\n${webUrl}\n\n` +
    `También puedes abrir la app con: ${deepLink}\n` +
    `Código: ${token}`
  );
}