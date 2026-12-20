export const GOOGLE_FETCH_TIMEOUT_MS = 12_000;

export const GOOGLE_FETCH_TIMEOUT_MESSAGE =
  "Google Maps tardó demasiado. Inténtalo de nuevo.";

/** Corta la espera si Places o Geocoding no responden. */
export function googleFetch(
  input: string,
  init?: RequestInit,
  timeoutMs = GOOGLE_FETCH_TIMEOUT_MS,
): Promise<Response> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(GOOGLE_FETCH_TIMEOUT_MESSAGE));
    }, timeoutMs);
    fetch(input, init).then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error: unknown) => {
        clearTimeout(timer);
        reject(error);
      },
    );
  });
}
