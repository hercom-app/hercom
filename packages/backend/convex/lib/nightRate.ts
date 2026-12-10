import { normalizeMoney } from "./money";

/** Inicio de la franja nocturna por defecto (23:00, hora local del país). */
export const DEFAULT_NIGHT_START_HOUR = 23;
/** Fin de la franja nocturna por defecto (05:00; a las 05:00 ya rige la tarifa de día). */
export const DEFAULT_NIGHT_END_HOUR = 5;

/** Datos del mercado que definen la tarifa por hora según el horario. */
export type NightRateConfig = {
  /** Tarifa de día, por hora. */
  hourlyRate: number;
  nightRateEnabled?: boolean;
  /** Tarifa nocturna, por hora. */
  nightHourlyRate?: number;
  /** Hora local (0-23) en que empieza la franja nocturna. */
  nightStartHour?: number;
  /** Hora local (0-23) en que termina; a esa hora ya rige la tarifa de día. */
  nightEndHour?: number;
  /** Zona horaria IANA del país (ej. America/Lima). */
  timezone: string;
};

export type ServiceRateQuote = {
  hourlyRate: number;
  isNight: boolean;
  listPrice: number;
};

/** Hora local (0-23) de un instante en la zona horaria dada. */
export function localHourOf(timestamp: number, timezone: string): number {
  const timeZone = timezone.trim() !== "" ? timezone.trim() : "America/Lima";
  try {
    const label = new Intl.DateTimeFormat("en-GB", {
      timeZone,
      hour: "2-digit",
      hourCycle: "h23",
    }).format(new Date(timestamp));
    const hour = Number.parseInt(label, 10);
    return Number.isFinite(hour) ? hour % 24 : 0;
  } catch {
    return new Date(timestamp).getHours() % 24;
  }
}

/**
 * La franja es [inicio, fin): con 23 → 5 son nocturnas las 23, 0, 1, 2, 3 y 4;
 * a las 05:00 ya rige la tarifa de día. Si cruza la medianoche, es inicio..24 y 0..fin.
 */
export function isNightHour(hour: number, startHour: number, endHour: number): boolean {
  if (startHour === endHour) {
    return false;
  }
  if (startHour < endHour) {
    return hour >= startHour && hour < endHour;
  }
  return hour >= startHour || hour < endHour;
}

export function isNightRateAt(config: NightRateConfig, timestamp: number): boolean {
  if (config.nightRateEnabled !== true) {
    return false;
  }
  if (config.nightHourlyRate === undefined || config.nightHourlyRate <= 0) {
    return false;
  }
  const hour = localHourOf(timestamp, config.timezone);
  return isNightHour(
    hour,
    config.nightStartHour ?? DEFAULT_NIGHT_START_HOUR,
    config.nightEndHour ?? DEFAULT_NIGHT_END_HOUR,
  );
}

/**
 * Tarifa por hora del servicio según la hora de INICIO (hora local del país).
 * Esa tarifa rige todo el servicio, incluidas las horas extra.
 */
export function resolveHourlyRateAt(config: NightRateConfig, startAt: number): number {
  if (isNightRateAt(config, startAt)) {
    return normalizeMoney(config.nightHourlyRate as number);
  }
  return normalizeMoney(config.hourlyRate);
}

export function quoteServiceListPrice(
  config: NightRateConfig,
  startAt: number,
  serviceHours: number,
): ServiceRateQuote {
  const isNight = isNightRateAt(config, startAt);
  const hourlyRate = resolveHourlyRateAt(config, startAt);
  return {
    hourlyRate,
    isNight,
    listPrice: normalizeMoney(hourlyRate * serviceHours),
  };
}

/** "23:00" a partir de una hora entera (0-23). */
export function formatHourLabel(hour: number): string {
  return `${String(hour).padStart(2, "0")}:00`;
}
