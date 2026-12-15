import assert from "node:assert/strict";
import test from "node:test";
import { waitForAppActive } from "./waitForAppActive.ts";

const delay = (ms: number) =>
  new Promise<void>((resolve) => {
    setTimeout(resolve, ms);
  });

test("waitForAppActive no se queda colgado si la app no vuelve a active", async () => {
  const started = Date.now();
  await waitForAppActive({
    currentState: "background",
    subscribe: () => () => {},
    delay,
    settleMs: 10,
    maxWaitMs: 40,
  });
  assert.ok(Date.now() - started < 500);
});

test("waitForAppActive espera el settle si ya está active", async () => {
  let waited = 0;
  await waitForAppActive({
    currentState: "active",
    subscribe: () => () => {},
    delay: async (ms) => {
      waited = ms;
    },
    settleMs: 25,
    maxWaitMs: 40,
  });
  assert.equal(waited, 25);
});
