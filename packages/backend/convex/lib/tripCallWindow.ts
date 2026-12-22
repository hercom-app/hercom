/** Chat y llamada valen desde la asignación hasta que se juntan e inicia el viaje. */
export const TRIP_CALL_STATUSES = [
  "assigned",
  "heading_to_pickup",
  "arrived_pickup",
] as const;

export type TripCallStatus = (typeof TRIP_CALL_STATUSES)[number];

export const TRIP_CALL_RING_MS = 45_000;

export function canPlaceTripCall(status: string): boolean {
  return (TRIP_CALL_STATUSES as readonly string[]).includes(status);
}

export function canUseTripChat(status: string): boolean {
  return canPlaceTripCall(status);
}
