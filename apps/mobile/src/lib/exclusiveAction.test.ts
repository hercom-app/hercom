import assert from "node:assert/strict";
import test from "node:test";
import { endExclusive, tryBeginExclusive } from "./exclusiveAction.ts";

test("QA-06 el primer toque de Buscar choferes entra", () => {
  const lock = { current: false };
  assert.equal(tryBeginExclusive(lock), true);
  assert.equal(lock.current, true);
});

test("QA-06 el segundo toque inmediato no vuelve a crear el servicio", () => {
  const lock = { current: false };
  assert.equal(tryBeginExclusive(lock), true);
  assert.equal(tryBeginExclusive(lock), false);
  endExclusive(lock);
  assert.equal(tryBeginExclusive(lock), true);
});
