import assert from "node:assert/strict";
import test from "node:test";
import {
  convexSiteUrl,
  createOAuthNonce,
  googleOAuthRedirectTo,
} from "./googleOAuthRedirect.ts";

test("pasa de convex.cloud a convex.site", () => {
  assert.equal(
    convexSiteUrl("https://lovable-kudu-343.convex.cloud"),
    "https://lovable-kudu-343.convex.site",
  );
});

test("el retorno de Google usa la página HTTPS que abre Expo Go", () => {
  const redirectTo = googleOAuthRedirectTo(
    "exps://example.on.expo.app/--/oauth",
    "https://lovable-kudu-343.convex.cloud",
    "nnonce1234567890",
  );
  assert.equal(
    redirectTo,
    "https://lovable-kudu-343.convex.site/oauth-app-return?target=exps%3A%2F%2Fexample.on.expo.app%2F--%2Foauth&nonce=nnonce1234567890",
  );
});

test("el nonce de handoff es bastante largo", () => {
  const nonce = createOAuthNonce();
  assert.equal(/^[A-Za-z0-9_-]{16,80}$/.test(nonce), true);
});
