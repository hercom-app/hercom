/** El chofer puede salir a recoger desde 3 horas antes del inicio. */
export const PICKUP_LEAVE_LEAD_MS = 3 * 60 * 60 * 1000;
export const PICKUP_REMINDER_3H_MS = 3 * 60 * 60 * 1000;
export const PICKUP_REMINDER_2H_MS = 2 * 60 * 60 * 1000;

export const PICKUP_LEAVE_TOO_EARLY_MESSAGE =
  "Puedes salir a recoger desde 3 horas antes del servicio.";

/** Espera gratuita en el punto de recojo; después corre el tiempo contratado. */
export const PICKUP_CLIENT_GRACE_MS = 5 * 60 * 1000;

export function pickupGraceEndsAt(arrivedPickupAt: number): number {
  return arrivedPickupAt + PICKUP_CLIENT_GRACE_MS;
}

/** Inicio del cómputo de horas del servicio según llegada y abordaje. */
export function pickupServiceBillingStartMs(
  arrivedPickupAt: number,
  departedWithClientAt: number,
): number {
  const graceEnd = pickupGraceEndsAt(arrivedPickupAt);
  return departedWithClientAt <= graceEnd ? departedWithClientAt : graceEnd;
}

export function canLeaveForPickupAt(
  scheduledPickupAt: number | undefined,
  now: number,
): boolean {
  if (scheduledPickupAt === undefined) {
    return true;
  }
  return now >= scheduledPickupAt - PICKUP_LEAVE_LEAD_MS;
}
