/**
 * Versión visible en el login.
 * `1.0` es la versión de producto. El último número sube en cada EAS Update
 * para comprobar en el teléfono que el update sí entró.
 *
 * No cambiar `expo.version` de app.json solo por este texto: esa cifra es el
 * runtime del APK instalado (`1.1.0`). Si se cambia, el APK actual deja de
 * recibir updates.
 *
 * Antes de cada `eas update`, subir `APP_UPDATE_REVISION` en 1.
 */
export const APP_MARKETING_VERSION = "1.0";
export const APP_UPDATE_REVISION = 12;

export function appVersionLabel(): string {
  return `v${APP_MARKETING_VERSION}.${APP_UPDATE_REVISION}`;
}
