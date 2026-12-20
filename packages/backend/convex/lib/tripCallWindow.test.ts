import assert from "node:assert/strict";
import test from "node:test";
import { canPlaceTripCall } from "./tripCallWindow.ts";

test("la llamada vale mientras el chofer va al recojo", () => {
  assert.equal(canPlaceTripCall("assigned"), true);
  assert.equal(canPlaceTripCall("heading_to_pickup"), true);
  assert.equal(canPlaceTripCall("arrived_pickup"), true);
});

test("la llamada se corta al iniciar el servicio", () => {
  assert.equal(canPlaceTripCall("pending"), false);
  assert.equal(canPlaceTripCall("in_progress"), false);
  assert.equal(canPlaceTripCall("en_route"), false);
  assert.equal(canPlaceTripCall("arrived_destination"), false);
  assert.equal(canPlaceTripCall("finished"), false);
  assert.equal(canPlaceTripCall("cancelled"), false);
});
