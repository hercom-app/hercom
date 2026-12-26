import { OUTSIDE_OPERATION_MESSAGE } from "@proyecto/backend/limaZones";

export const KNOWN_SERVER_MESSAGES = [
  OUTSIDE_OPERATION_MESSAGE,
  "Hercom todavía no opera fuera de Lima Metropolitana (provincia de Lima) y el Callao.",
  "Este DNI ya está registrado",
  "Indica tus años de experiencia manejando",
  "DNI inválido",
  "Sube las 3 fotos del brevete físico",
  "Sube el brevete digital",
  "Sube la selfie sosteniendo el brevete",
  "Debes firmar digitalmente la autorización",
  "Selecciona tu departamento",
  "Debes ser mayor de 18 años",
  "Faltan las 6 fotos del vehículo",
  "Puedes editar partida o destino solo antes de enviar el anticipo.",
  "Código de seguridad equivocado, intente nuevamente",
  "Código de seguridad incorrecto",
  "Escribe un correo válido.",
  "No pudimos enviar el código. Intenta de nuevo.",
  "No pudimos enviar el código. Intenta más tarde.",
] as const;

export function isTechnicalServerError(text: string): boolean {
  return (
    /\[CONVEX\b/i.test(text) ||
    /\bServer Error\b/.test(text) ||
    /Request ID:/i.test(text) ||
    /ArgumentValidationError/i.test(text) ||
    /Called by client/i.test(text)
  );
}

export function knownServerMessage(blob: string): string | null {
  for (const known of KNOWN_SERVER_MESSAGES) {
    if (blob.includes(known)) {
      if (known === "Código de seguridad incorrecto") {
        return "Código de seguridad equivocado, intente nuevamente";
      }
      if (
        known ===
        "Hercom todavía no opera fuera de Lima Metropolitana (provincia de Lima) y el Callao."
      ) {
        return OUTSIDE_OPERATION_MESSAGE;
      }
      return known.endsWith(".") || known.endsWith("nuevamente")
        ? known
        : `${known}.`;
    }
  }
  return null;
}

/** Campo faltante o sobrante: se traduce y no se manda a Sentry. */
export function argumentValidationField(blob: string): string | null {
  const argLine = blob.match(/ArgumentValidationError[^\n]*/i)?.[0];
  if (argLine === undefined) {
    return null;
  }
  const missing = argLine.match(
    /missing (?:the )?required field [`'"]([^`'"]+)[`'"]/i,
  );
  if (missing?.[1] !== undefined) {
    return missing[1];
  }
  const extra = argLine.match(/unexpected field [`'"]([^`'"]+)[`'"]/i);
  return extra?.[1] ?? null;
}

/**
 * Texto para la persona. Si Convex manda un mensaje de negocio dentro de
 * un envoltorio técnico, se queda con el mensaje y no con «Server Error».
 */
export function userFacingConvexText(parts: {
  structured: string | null;
  raw: string;
}): string | null {
  const structured = parts.structured?.trim() ?? "";
  if (structured !== "" && !isTechnicalServerError(structured)) {
    return knownServerMessage(structured) ?? structured;
  }
  const known = knownServerMessage(parts.raw);
  if (known !== null) {
    return known;
  }
  return null;
}

export function shouldCaptureConvexError(blob: string): boolean {
  if (knownServerMessage(blob) !== null) {
    return false;
  }
  if (blob.includes("drivingExperienceYears")) {
    return false;
  }
  if (argumentValidationField(blob) !== null) {
    return false;
  }
  return isTechnicalServerError(blob);
}
