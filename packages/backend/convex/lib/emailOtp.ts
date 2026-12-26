export const HERCOM_EMAIL_OTP_ID = "hercom-email";
export const EMAIL_OTP_MAX_AGE_S = 60 * 15;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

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

/** Código de 6 dígitos, con ceros a la izquierda si hace falta. */
export function generateSixDigitCode(
  randomUint32: () => number = defaultRandomUint32,
): string {
  return String(randomUint32() % 1_000_000).padStart(6, "0");
}

function defaultRandomUint32(): number {
  const bytes = new Uint32Array(1);
  crypto.getRandomValues(bytes);
  return bytes[0] ?? 0;
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function signInCodeEmailText(code: string): string {
  return [
    `Tu código para entrar a Hercom es ${code}.`,
    "",
    "Caduca en 15 minutos. Si no pediste este código, ignora este correo.",
  ].join("\n");
}

export function signInCodeEmailHtml(code: string): string {
  const safeCode = escapeHtml(code);
  return `<!DOCTYPE html>
<html lang="es">
<body style="margin:0;padding:0;background:#ffffff;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#ffffff;">
    <tr>
      <td align="center" style="padding:48px 24px;">
        <table role="presentation" width="480" cellpadding="0" cellspacing="0" style="width:480px;max-width:480px;">
          <tr>
            <td style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;">
              <p style="margin:0 0 10px;font-size:13px;line-height:1.4;color:#6b7280;">Hercom</p>
              <h1 style="margin:0 0 16px;font-size:28px;line-height:1.2;font-weight:600;letter-spacing:-0.03em;color:#111111;">Tu código para entrar</h1>
              <p style="margin:0 0 24px;font-size:16px;line-height:1.6;color:#374151;">Escríbelo en la app. Caduca en 15 minutos.</p>
              <p style="margin:0 0 24px;font-size:36px;line-height:1.2;font-weight:700;letter-spacing:0.24em;color:#0B70FE;">${safeCode}</p>
              <p style="margin:0;font-size:14px;line-height:1.6;color:#6b7280;">Si no pediste este código, ignora este correo.</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}
