import assert from "node:assert/strict";
import test from "node:test";
import { canPlaceTripCall, canUseTripChat } from "./tripCallWindow.ts";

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

test("el chat usa la misma ventana que la llamada", () => {
  assert.equal(canUseTripChat("assigned"), true);
  assert.equal(canUseTripChat("heading_to_pickup"), true);
  assert.equal(canUseTripChat("arrived_pickup"), true);
  assert.equal(canUseTripChat("in_progress"), false);
  assert.equal(canUseTripChat("arrived_destination"), false);
  assert.equal(canUseTripChat("finished"), false);
});
