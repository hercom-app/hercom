const ONE_HOUR_MS = 60 * 60 * 1000;
const FIVE_MIN_MS = 5 * 60 * 1000;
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

/** Primera hora que se puede elegir: dentro de 1 h, en una marca de 5 minutos. */
export function firstPickupSlotAt(now = Date.now()): number {
  const earliest = now + ONE_HOUR_MS;
  const date = new Date(earliest);
  date.setSeconds(0, 0);
  if (date.getTime() < earliest) {
    date.setMinutes(date.getMinutes() + 1);
  }
  const remainder = date.getMinutes() % 5;
  if (remainder !== 0) {
    date.setMinutes(date.getMinutes() + (5 - remainder));
  }
  return date.getTime();
}

/** Horas de un día ya elegido, cada 5 minutos. Hoy empieza dentro de 1 h. */
export function pickupSlotsForDay(dayStart: number, now = Date.now()): number[] {
  const earliest = firstPickupSlotAt(now);
  const dayEnd = new Date(dayStart);
  dayEnd.setHours(23, 55, 0, 0);
  const end = Math.min(dayEnd.getTime(), maximumScheduledPickupAt());
  const start = Math.max(dayStart, earliest);
  const slots: number[] = [];
  for (let cursor = start; cursor <= end; cursor += FIVE_MIN_MS) {
    slots.push(cursor);
  }
  return slots;
}
