import assert from "node:assert/strict";
import test from "node:test";
import { offerRadiusOptions, snapOfferRadiusKm } from "./offerRadiusOptions.ts";

test("solo ofrece 5, 10, 15 y 20 km cuando el mercado lo permite", () => {
  assert.deepEqual(offerRadiusOptions(30), [5, 10, 15, 20]);
});

test("oculta las opciones por encima del máximo del mercado", () => {
  assert.deepEqual(offerRadiusOptions(12), [5, 10]);
});

test("un radio viejo de 30 km queda en 20", () => {
  assert.equal(snapOfferRadiusKm(30, 30), 20);
});

test("sin preferencia usa la opción más alta permitida", () => {
  assert.equal(snapOfferRadiusKm(undefined, 30), 20);
  assert.equal(snapOfferRadiusKm(undefined, 12), 10);
});
