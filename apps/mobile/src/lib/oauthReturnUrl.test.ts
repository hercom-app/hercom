import assert from "node:assert/strict";
import test from "node:test";
import { parseOAuthReturnUrl } from "./oauthReturnUrl.ts";

test("lee el código cuando Android devuelve el scheme con host", () => {
  const parsed = parseOAuthReturnUrl("choferes://oauth?code=abc123");
  assert.equal(parsed.code, "abc123");
  assert.equal(parsed.errorMessage, null);
});

test("lee el código en choferes://?code= aunque el host esté vacío", () => {
  const parsed = parseOAuthReturnUrl("choferes://?code=from-empty-host");
  assert.equal(parsed.code, "from-empty-host");
});

test("un retorno sin código no inventa uno", () => {
  const parsed = parseOAuthReturnUrl("choferes://oauth");
  assert.equal(parsed.code, null);
  assert.equal(parsed.errorMessage, null);
});

test("lee el código cuando Expo Go vuelve por exps", () => {
  const parsed = parseOAuthReturnUrl(
    "exps://example.on.expo.app/--/oauth?code=12345678",
  );
  assert.equal(parsed.code, "12345678");
  assert.equal(parsed.errorMessage, null);
});
