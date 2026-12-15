import assert from "node:assert/strict";
import test from "node:test";
import { radiusKmFromTrack, snapRadiusKm } from "./radiusStops.ts";

test("un radio viejo de 30 km cae en 20", () => {
  assert.equal(snapRadiusKm(30), 20);
});

test("arrastrar la bolita solo deja 5, 10, 15 o 20", () => {
  assert.equal(radiusKmFromTrack(0, 300), 5);
  assert.equal(radiusKmFromTrack(100, 300), 10);
  assert.equal(radiusKmFromTrack(200, 300), 15);
  assert.equal(radiusKmFromTrack(300, 300), 20);
  assert.equal(radiusKmFromTrack(40, 300), 5);
});
