/**
 * El modal de calificación del chofer no debe reabrirse si ya lo cerró
 * o si el resumen del viaje está encima.
 */
export function shouldOpenDriverRatingPrompt(input: {
  pendingServiceId: string | null | undefined;
  modalOpen: boolean;
  summaryOpen: boolean;
  dismissedIds: ReadonlySet<string>;
}): boolean {
  const pending = input.pendingServiceId;
  if (pending === null || pending === undefined || pending === "") {
    return false;
  }
  if (input.modalOpen || input.summaryOpen) {
    return false;
  }
  if (input.dismissedIds.has(pending)) {
    return false;
  }
  return true;
}
