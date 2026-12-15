export const RADIUS_STOPS_KM = [5, 10, 15, 20] as const;

export function snapRadiusKm(km: number, stops: readonly number[] = RADIUS_STOPS_KM): number {
  const first = stops[0];
  if (first === undefined) {
    return 5;
  }
  return stops.reduce(
    (best, stop) => (Math.abs(stop - km) < Math.abs(best - km) ? stop : best),
    first,
  );
}

/** La bolita solo puede quedar en una de las distancias, nunca entre medias. */
export function radiusKmFromTrack(x: number, width: number, stops: readonly number[] = RADIUS_STOPS_KM): number {
  const first = stops[0];
  if (first === undefined) {
    return 5;
  }
  if (stops.length === 1 || width <= 0) {
    return first;
  }
  const ratio = Math.min(1, Math.max(0, x / width));
  const index = Math.round(ratio * (stops.length - 1));
  return stops[index] ?? stops[stops.length - 1] ?? first;
}
