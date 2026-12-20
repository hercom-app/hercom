export const PICKUP_GPS_TIMEOUT_MS = 15_000;

export const PICKUP_GPS_TIMEOUT_MESSAGE =
  "No se pudo obtener tu ubicación a tiempo. Inténtalo de nuevo.";

export function withPickupGpsTimeout<T>(
  promise: Promise<T>,
  timeoutMs = PICKUP_GPS_TIMEOUT_MS,
): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(PICKUP_GPS_TIMEOUT_MESSAGE));
    }, timeoutMs);
    promise.then(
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
