/**
 * Borrador del código de inicio, por servicio.
 * El checklist desmonta la hoja del viaje; el código no puede vivir ahí.
 */
const drafts = new Map<string, string>();

export function readPickupCodeDraft(serviceId: string): string {
  return drafts.get(serviceId) ?? "";
}

export function writePickupCodeDraft(serviceId: string, code: string): void {
  const digits = code.replace(/\D/g, "").slice(0, 4);
  if (digits === "") {
    drafts.delete(serviceId);
    return;
  }
  drafts.set(serviceId, digits);
}

export function clearPickupCodeDraft(serviceId: string): void {
  drafts.delete(serviceId);
}
