/** Evita el splash de marca al volver de cámara, galería u otra app externa. */
let suppressUntilMs = 0;

export function beginExternalAppHandoff(durationMs = 120_000): void {
  suppressUntilMs = Date.now() + durationMs;
}

export function shouldSuppressResumeBrandSplash(): boolean {
  return Date.now() < suppressUntilMs;
}