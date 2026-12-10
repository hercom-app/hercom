const ONE_HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;
const MAX_ADVANCE_DAYS = 3;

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

function startOfLocalDay(timestamp: number): number {
  const date = new Date(timestamp);
  date.setHours(0, 0, 0, 0);
  return date.getTime();
}

/** Último instante permitido: fin del día calendario a +3 días (America/Lima, reloj local). */
export function maximumScheduledPickupAt(): number {
  const end = new Date(startOfLocalDay(Date.now()) + MAX_ADVANCE_DAYS * DAY_MS);
  end.setHours(23, 59, 59, 999);
  return end.getTime();
}

export function clampScheduledPickupAt(candidate: number): number {
  const min = minimumScheduledPickupAt();
  const max = maximumScheduledPickupAt();
  return Math.min(Math.max(candidate, min), max);
}

/** Días seleccionables (hoy … hoy+3). */
export function selectableServiceDays(): number[] {
  const today = startOfLocalDay(Date.now());
  return Array.from({ length: MAX_ADVANCE_DAYS + 1 }, (_, index) => today + index * DAY_MS);
}
