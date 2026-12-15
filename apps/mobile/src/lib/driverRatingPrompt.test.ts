import assert from "node:assert/strict";
import test from "node:test";
import { shouldOpenDriverRatingPrompt } from "./driverRatingPrompt.ts";

const pending = "svc_1";

test("abre la calificación si hay viaje pendiente", () => {
  assert.equal(
    shouldOpenDriverRatingPrompt({
      pendingServiceId: pending,
      modalOpen: false,
      summaryOpen: false,
      dismissedIds: new Set(),
    }),
    true,
  );
});

test("no reabre si el chofer ya omitió ese viaje", () => {
  assert.equal(
    shouldOpenDriverRatingPrompt({
      pendingServiceId: pending,
      modalOpen: false,
      summaryOpen: false,
      dismissedIds: new Set([pending]),
    }),
    false,
  );
});

test("no abre encima del resumen ni si el modal ya está visible", () => {
  assert.equal(
    shouldOpenDriverRatingPrompt({
      pendingServiceId: pending,
      modalOpen: true,
      summaryOpen: false,
      dismissedIds: new Set(),
    }),
    false,
  );
  assert.equal(
    shouldOpenDriverRatingPrompt({
      pendingServiceId: pending,
      modalOpen: false,
      summaryOpen: true,
      dismissedIds: new Set(),
    }),
    false,
  );
});
