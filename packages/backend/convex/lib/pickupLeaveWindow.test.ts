import assert from "node:assert/strict";
import test from "node:test";
import {
  canLeaveForPickupAt,
  PICKUP_CLIENT_GRACE_MS,
  PICKUP_LEAVE_LEAD_MS,
  pickupServiceBillingStartMs,
} from "./pickupLeaveWindow.ts";

test("salir a recoger se abre 3 horas antes del servicio", () => {
  const pickup = 1_000_000_000_000;
  assert.equal(canLeaveForPickupAt(pickup, pickup - PICKUP_LEAVE_LEAD_MS - 1), false);
  assert.equal(canLeaveForPickupAt(pickup, pickup - PICKUP_LEAVE_LEAD_MS), true);
  assert.equal(canLeaveForPickupAt(pickup, pickup + 60_000), true);
  assert.equal(canLeaveForPickupAt(undefined, pickup), true);
});

test("tras 5 min en el recojo el tiempo contratado corre desde el fin de gracia", () => {
  const arrived = 1_000_000_000_000;
  const graceEnd = arrived + PICKUP_CLIENT_GRACE_MS;
  assert.equal(
    pickupServiceBillingStartMs(arrived, arrived + 2 * 60_000),
    arrived + 2 * 60_000,
  );
  assert.equal(pickupServiceBillingStartMs(arrived, graceEnd + 3 * 60_000), graceEnd);
});
