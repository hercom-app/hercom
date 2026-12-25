import assert from "node:assert/strict";
import test from "node:test";
import {
  canLeaveForPickupAt,
  getPickupGraceState,
  PICKUP_CLIENT_GRACE_MS,
  PICKUP_LEAVE_LEAD_MS,
} from "./pickupLeaveWindow.ts";

test("salir a recoger se abre 3 horas antes del servicio", () => {
  const pickup = 1_000_000_000_000;
  assert.equal(canLeaveForPickupAt(pickup, pickup - PICKUP_LEAVE_LEAD_MS - 1), false);
  assert.equal(canLeaveForPickupAt(pickup, pickup - PICKUP_LEAVE_LEAD_MS), true);
  assert.equal(canLeaveForPickupAt(undefined, pickup), true);
});

test("cinco minutos de gracia y luego tiempo de servicio", () => {
  const arrived = 1_000_000_000_000;
  const midGrace = arrived + 2 * 60_000;
  assert.equal(getPickupGraceState(arrived, midGrace).phase, "grace");
  const afterGrace = arrived + PICKUP_CLIENT_GRACE_MS + 30_000;
  assert.equal(getPickupGraceState(arrived, afterGrace).phase, "service");
});
