/** URL de Convex Site a partir de `EXPO_PUBLIC_CONVEX_URL`. */
export function convexSiteUrl(cloudUrl: string): string {
  return cloudUrl.replace(".convex.cloud", ".convex.site").replace(/\/$/, "");
}

/**
 * Chrome Custom Tabs sigue un retorno HTTPS. Convex Auth añade `code`
 * y `/oauth-app-return` abre Expo Go.
 */
export function googleOAuthRedirectTo(
  appReturnUrl: string,
  cloudUrl: string,
  nonce: string,
): string {
  const site = convexSiteUrl(cloudUrl);
  return `${site}/oauth-app-return?target=${encodeURIComponent(appReturnUrl)}&nonce=${encodeURIComponent(nonce)}`;
}

export function createOAuthNonce(): string {
  return `n${Date.now().toString(36)}${Math.random().toString(36).slice(2, 12)}${Math.random().toString(36).slice(2, 12)}`;
}
