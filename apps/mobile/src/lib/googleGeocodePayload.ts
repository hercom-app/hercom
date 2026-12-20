export type GoogleGeocodePayload = {
  status?: string;
  results?: unknown;
  error_message?: string;
};

const NO_ADDRESS = "Google Maps no encontró dirección para esta ubicación.";

/** Google a veces responde 200 sin `results`. Eso no debe tumbar el recojo. */
export function googleGeocodeResults(data: GoogleGeocodePayload): unknown[] {
  if (data.status !== "OK" || !Array.isArray(data.results) || data.results.length === 0) {
    throw new Error(data.error_message ?? NO_ADDRESS);
  }
  return data.results;
}
