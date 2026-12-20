import assert from "node:assert/strict";
import test from "node:test";
import { googleGeocodeResults } from "./googleGeocodePayload.ts";

test("QA-01 acepta una respuesta OK con resultados", () => {
  const results = googleGeocodeResults({
    status: "OK",
    results: [{ formatted_address: "Lima" }],
  });
  assert.equal(results.length, 1);
});

test("QA-01 un cuerpo sin results no lanza TypeError", () => {
  assert.throws(
    () => googleGeocodeResults({ status: "OK" }),
    (error: unknown) => {
      assert.ok(error instanceof Error);
      assert.equal(error.name, "Error");
      assert.match(error.message, /no encontró dirección/);
      return true;
    },
  );
});

test("QA-01 results vacío usa el mensaje de dirección, no un TypeError", () => {
  assert.throws(
    () => googleGeocodeResults({ status: "OK", results: [] }),
    /no encontró dirección/,
  );
});
