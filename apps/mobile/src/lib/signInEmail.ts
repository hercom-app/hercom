const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const HERCOM_EMAIL_OTP_ID = "hercom-email";

/** Correo de acceso: minúsculas y sin espacios. `null` si no sirve. */
export function normalizeSignInEmail(raw: string): string | null {
  const email = raw.trim().toLowerCase();
  if (email.length < 5 || email.length > 254) {
    return null;
  }
  if (!EMAIL_PATTERN.test(email)) {
    return null;
  }
  return email;
}

export function signInEmailErrorMessage(error: unknown): string | null {
  const raw =
    error instanceof Error
      ? error.message
      : typeof error === "string"
        ? error
        : "";
  if (/could not verify code/i.test(raw) || /invalid.*code/i.test(raw)) {
    return "El código no es válido o ya caducó. Pide uno nuevo.";
  }
  if (/too many failed attempts/i.test(raw)) {
    return "Hubo demasiados intentos. Espera un momento y pide un código nuevo.";
  }
  if (/escribe un correo válido/i.test(raw)) {
    return "Escribe un correo válido.";
  }
  if (/no pudimos enviar el código/i.test(raw)) {
    const match = raw.match(/No pudimos enviar el código[^.]*\./i);
    return match?.[0] ?? "No pudimos enviar el código. Intenta de nuevo.";
  }
  return null;
}
