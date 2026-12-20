import assert from "node:assert/strict";
import test from "node:test";
import {
  knownServerMessage,
  shouldCaptureConvexError,
} from "./convexErrorClassify.ts";

test("QA-12 un mensaje de negocio no se captura en Sentry", () => {
  const blob = "Uncaught Error: Este DNI ya está registrado";
  assert.equal(knownServerMessage(blob), "Este DNI ya está registrado.");
  assert.equal(shouldCaptureConvexError(blob), false);
});

test("QA-12 un Server Error técnico sí se captura", () => {
  const blob = "[CONVEX M(services:create)] Server Error\nRequest ID: abc";
  assert.equal(shouldCaptureConvexError(blob), true);
});

test("QA-12 missing required field no se captura", () => {
  const blob =
    'ArgumentValidationError: missing required field `serviceHours`';
  assert.equal(shouldCaptureConvexError(blob), false);
});

test("QA-12 un ArgumentValidationError sin esa redacción sí se captura", () => {
  const blob = "ArgumentValidationError: Value does not match validator";
  assert.equal(shouldCaptureConvexError(blob), true);
});
