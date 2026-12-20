/** La llamada por internet solo vale hasta que el chofer llega al recojo. */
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
