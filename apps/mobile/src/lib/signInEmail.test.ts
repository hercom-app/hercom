import assert from "node:assert/strict";
import test from "node:test";
import {
  normalizeSignInEmail,
  signInEmailErrorMessage,
} from "./signInEmail.ts";

test("normaliza el correo de acceso", () => {
  assert.equal(normalizeSignInEmail(" Ana@Gmail.com "), "ana@gmail.com");
});

test("rechaza un correo incompleto", () => {
  assert.equal(normalizeSignInEmail("ana@gmail"), null);
});

test("traduce un código vencido", () => {
  assert.equal(
    signInEmailErrorMessage(new Error("Could not verify code")),
    "El código no es válido o ya caducó. Pide uno nuevo.",
  );
  assert.equal(signInEmailErrorMessage(new Error("otro fallo")), null);
});
