/**
 * Tarifa horaria de referencia para servicio de chofer de reemplazo.
 */
export const HOURLY_SERVICE_RATE_PEN = 40;

/**
 * Tarifa horaria nocturna de referencia (franja 23:00–05:00, hora local).
 * Es el valor inicial; se edita en la web interna → Moneda y tipo de cambio.
 */
export const NIGHT_HOURLY_SERVICE_RATE_PEN = 50;

/**
 * Contratación mínima del servicio (en horas).
 */
export const MIN_SERVICE_HOURS = 2;

/**
 * Tarifa base mínima para crear un servicio (= tarifa horaria × horas mínimas).
 */
export const MIN_SERVICE_PRICE_PEN =
  HOURLY_SERVICE_RATE_PEN * MIN_SERVICE_HOURS;

/**
 * Comisión de Hercom sobre lo que gana el chofer en el viaje.
 * Defecto: 25%. Un distrito puede fijar otro porcentaje.
 */
export const PLATFORM_COMMISSION_RATE = 0.25;

/**
 * Piso de saldo del chofer. Puede quedar en -15; por debajo no se le asigna otro viaje.
 */
export const MIN_DRIVER_WALLET_BALANCE = -15;

/**
 * Comisión de plataforma sobre la ganancia del chofer (tarifa del viaje).
 * Redondea a 2 decimales.
 */
export function computePlatformCommission(
  driverEarnings: number,
  commissionRate: number = PLATFORM_COMMISSION_RATE,
): number {
  return Math.round(driverEarnings * commissionRate * 100) / 100;
}

/**
 * Adelanto que el cliente entrega al chofer antes de salir (25% de lo que paga el cliente, con descuento).
 * No es la comisión de Hercom.
 */
export const CLIENT_ADVANCE_RATE = 0.25;

/**
 * Tiempo máximo que una solicitud `pending` permanece abierta para ofertar.
 * Pasado ese lapso se cancela automáticamente.
 */
export const PENDING_SERVICE_TTL_MS = 2 * 60 * 60 * 1000;

/** Aviso al cliente si aún no pagó el anticipo. */
export const ADVANCE_REMINDER_MS = 5 * 60 * 1000;

/** Si el anticipo no se registra, la reserva se cancela. */
export const ADVANCE_TIMEOUT_MS = 10 * 60 * 1000;

export const ADVANCE_TIMEOUT_CLIENT_MESSAGE =
  "Tu reserva no ha sido generada porque no se realizó el anticipo.";

/** `clientPaysTotal`: total a pagar el cliente (tarifa con promo), no la lista del chofer. */
export function computeClientAdvance(clientPaysTotal: number): number {
  return Math.round(clientPaysTotal * CLIENT_ADVANCE_RATE * 100) / 100;
}

/**
 * Descuento máximo de promoción festiva: 25%.
 * A ese tope Hercom deja de ganar (el cliente paga lo mismo que el neto del chofer).
 */
export const MAX_PROMOTION_DISCOUNT_RATE = PLATFORM_COMMISSION_RATE;

/**
 * Alias de compatibilidad con código existente.
 */
export const computeDriverCommission = computePlatformCommission;
