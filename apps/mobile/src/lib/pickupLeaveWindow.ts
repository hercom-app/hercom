/** El chofer puede salir a recoger desde 3 horas antes del inicio. */
export const PICKUP_LEAVE_LEAD_MS = 3 * 60 * 60 * 1000;

export const PICKUP_LEAVE_TOO_EARLY_MESSAGE =
  "Puedes salir a recoger desde 3 horas antes del servicio.";

export const PICKUP_CLIENT_GRACE_MS = 5 * 60 * 1000;

export function pickupGraceEndsAt(arrivedPickupAt: number): number {
  return arrivedPickupAt + PICKUP_CLIENT_GRACE_MS;
}

export function pickupServiceBillingStartMs(
  arrivedPickupAt: number,
  departedWithClientAt: number,
): number {
  const graceEnd = pickupGraceEndsAt(arrivedPickupAt);
  return departedWithClientAt <= graceEnd ? departedWithClientAt : graceEnd;
}

export type PickupGracePhase = "grace" | "service";

export function getPickupGraceState(
  arrivedPickupAt: number,
  now: number,
): {
  phase: PickupGracePhase;
  graceRemainingMs: number;
  serviceElapsedMs: number;
} {
  const graceEnd = pickupGraceEndsAt(arrivedPickupAt);
  if (now < graceEnd) {
    return {
      phase: "grace",
      graceRemainingMs: graceEnd - now,
      serviceElapsedMs: 0,
    };
  }
  return {
    phase: "service",
    graceRemainingMs: 0,
    serviceElapsedMs: now - graceEnd,
  };
}

export function formatPickupGraceCountdown(remainingMs: number): string {
  const totalSec = Math.max(0, Math.ceil(remainingMs / 1000));
  const minutes = Math.floor(totalSec / 60);
  const seconds = totalSec % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

export function formatPickupGraceMinutes(remainingMs: number): string {
  const minutes = Math.max(1, Math.ceil(remainingMs / 60_000));
  return `${minutes} min`;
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
