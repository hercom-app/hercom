import assert from "node:assert/strict";
import test from "node:test";
import {
  canLeaveForPickupAt,
  PICKUP_LEAVE_LEAD_MS,
} from "./pickupLeaveWindow.ts";

test("salir a recoger se abre 3 horas antes del servicio", () => {
  const pickup = 1_000_000_000_000;
  assert.equal(canLeaveForPickupAt(pickup, pickup - PICKUP_LEAVE_LEAD_MS - 1), false);
  assert.equal(canLeaveForPickupAt(pickup, pickup - PICKUP_LEAVE_LEAD_MS), true);
  assert.equal(canLeaveForPickupAt(pickup, pickup + 60_000), true);
  assert.equal(canLeaveForPickupAt(undefined, pickup), true);
});
