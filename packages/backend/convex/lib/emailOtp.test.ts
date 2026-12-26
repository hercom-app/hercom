import assert from "node:assert/strict";
import test from "node:test";
import {
  generateSixDigitCode,
  normalizeSignInEmail,
  signInCodeEmailText,
} from "./emailOtp.ts";

test("normaliza el correo a minúsculas", () => {
  assert.equal(normalizeSignInEmail("  Ana@Gmail.com "), "ana@gmail.com");
});

test("rechaza un correo incompleto", () => {
  assert.equal(normalizeSignInEmail("ana@gmail"), null);
  assert.equal(normalizeSignInEmail("sin-arroba"), null);
});

test("el código siempre tiene 6 dígitos", () => {
  assert.equal(generateSixDigitCode(() => 7), "000007");
  assert.equal(generateSixDigitCode(() => 1_000_042), "000042");
  assert.match(generateSixDigitCode(() => 999_999), /^\d{6}$/);
});

test("el texto del correo lleva el código", () => {
  assert.match(signInCodeEmailText("123456"), /123456/);
});
