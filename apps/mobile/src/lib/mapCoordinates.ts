/** Coordenadas válidas para `react-native-maps` (evita crash nativo con NaN). */
export function isValidMapCoordinate(lat: number, lng: number): boolean {
  return (
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    Math.abs(lat) <= 90 &&
    Math.abs(lng) <= 180
  );
}

export function sanitizeCoords(
  coords: { lat: number; lng: number } | null,
): { lat: number; lng: number } | null {
  if (coords === null) {
    return null;
  }
  if (!isValidMapCoordinate(coords.lat, coords.lng)) {
    return null;
  }
  return coords;
}