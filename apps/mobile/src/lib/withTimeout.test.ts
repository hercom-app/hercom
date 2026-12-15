import assert from "node:assert/strict";
import test from "node:test";
import { withTimeout } from "./withTimeout.ts";

test("withTimeout resuelve si la promesa termina a tiempo", async () => {
  const value = await withTimeout(Promise.resolve("ok"), 200, "tardó");
  assert.equal(value, "ok");
});

test("withTimeout rechaza si la promesa no termina", async () => {
  await assert.rejects(
    () => withTimeout(new Promise(() => {}), 30, "La subida no respondió."),
    /La subida no respondió/,
  );
});
