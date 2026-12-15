/** Kilómetros que el chofer puede elegir. No hay otros valores. */
export const OFFER_RADIUS_OPTIONS_KM = [5, 10, 15, 20] as const;

export function offerRadiusOptions(marketMaxKm: number): number[] {
  return OFFER_RADIUS_OPTIONS_KM.filter((km) => km <= marketMaxKm);
}

/** Acerca un radio guardado (o vacío) a una de las opciones permitidas. */
export function snapOfferRadiusKm(
  preferred: number | undefined,
  marketMaxKm: number,
): number {
  const options = offerRadiusOptions(marketMaxKm);
  if (options.length === 0) {
    return Math.max(1, Math.round(marketMaxKm));
  }
  if (preferred === undefined || !Number.isFinite(preferred) || preferred <= 0) {
    return options[options.length - 1]!;
  }
  let best = options[0]!;
  let bestDistance = Math.abs(preferred - best);
  for (const option of options) {
    const distance = Math.abs(preferred - option);
    if (distance < bestDistance) {
      best = option;
      bestDistance = distance;
    }
  }
  return best;
}
