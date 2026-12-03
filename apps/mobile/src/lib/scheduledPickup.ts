const ONE_HOUR_MS = 60 * 60 * 1000;

/** Hora sugerida al abrir el flujo: ahora + 1 h, sin segundos. */
export function defaultScheduledPickupAt(): number {
  const value = new Date(Date.now() + ONE_HOUR_MS);
  value.setSeconds(0, 0);
  return value.getTime();
}

export function formatScheduledPickup(timestamp: number): string {
  return new Intl.DateTimeFormat("es-PE", {
    timeZone: "America/Lima",
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(timestamp));
}

/** Lo más pronto permitido: ahora + 1 h (tiempo mínimo para que llegue un chofer). */
export function minimumScheduledPickupAt(): number {
  const value = new Date(Date.now() + ONE_HOUR_MS);
  value.setSeconds(0, 0);
  return value.getTime();
}

export function clampScheduledPickupAt(candidate: number): number {
  return Math.max(candidate, minimumScheduledPickupAt());
}
