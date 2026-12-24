/** El chofer puede salir a recoger desde 3 horas antes del inicio. */
export const PICKUP_LEAVE_LEAD_MS = 3 * 60 * 60 * 1000;
export const PICKUP_REMINDER_3H_MS = 3 * 60 * 60 * 1000;
export const PICKUP_REMINDER_2H_MS = 2 * 60 * 60 * 1000;

export const PICKUP_LEAVE_TOO_EARLY_MESSAGE =
  "Puedes salir a recoger desde 3 horas antes del servicio.";

export function canLeaveForPickupAt(
  scheduledPickupAt: number | undefined,
  now: number,
): boolean {
  if (scheduledPickupAt === undefined) {
    return true;
  }
  return now >= scheduledPickupAt - PICKUP_LEAVE_LEAD_MS;
}
