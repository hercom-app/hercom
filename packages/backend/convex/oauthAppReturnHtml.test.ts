import assert from "node:assert/strict";
import test from "node:test";
import {
  androidExpoGoIntent,
  oauthAppReturnHtml,
} from "./oauthAppReturnHtml.ts";

test("el retorno OAuth reabre Expo Go sin texto visible", () => {
  const html = oauthAppReturnHtml(
    "exps://example.on.expo.app/--/oauth?code=12345678",
  );
  assert.equal(html.includes("Volviendo a Hercom"), false);
  assert.equal(html.includes("Abrir Hercom"), false);
  assert.equal(
    html.includes(
      'content="0;url=exps://example.on.expo.app/--/oauth?code=12345678"',
    ),
    true,
  );
  assert.equal(html.includes("host.exp.exponent"), true);
});

test("arma el intent de Android para el túnel de Expo Go", () => {
  assert.equal(
    androidExpoGoIntent("exps://example.on.expo.app/--/oauth?code=12345678"),
    "intent://example.on.expo.app/--/oauth?code=12345678#Intent;scheme=exps;package=host.exp.exponent;action=android.intent.action.VIEW;category=android.intent.category.BROWSABLE;end",
  );
});
