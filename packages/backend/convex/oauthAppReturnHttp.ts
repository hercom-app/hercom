import { httpAction } from "./_generated/server";
import { internal } from "./_generated/api";
import { oauthAppReturnHtml } from "./oauthAppReturnHtml";

const ALLOWED_PREFIXES = ["exp://", "exps://", "choferes://", "exp+choferes://"];

function isAllowedTarget(target: string): boolean {
  return ALLOWED_PREFIXES.some((prefix) => target.startsWith(prefix));
}

function appendCode(target: string, code: string): string {
  const join = target.includes("?") ? "&" : "?";
  return `${target}${join}code=${encodeURIComponent(code)}`;
}

/**
 * Cierre HTTPS del OAuth. Guarda el código y reabre Expo Go
 * para que la app complete el login. Sin pantalla intermedia.
 */
export const oauthAppReturn = httpAction(async (ctx, request) => {
  const url = new URL(request.url);
  const code = url.searchParams.get("code")?.trim() ?? "";
  const target = url.searchParams.get("target")?.trim() ?? "";
  const nonce = url.searchParams.get("nonce")?.trim() ?? "";

  if (code === "" || !isAllowedTarget(target) || nonce === "") {
    return new Response(null, { status: 400 });
  }

  await ctx.runMutation(internal.oauthHandoff.save, { nonce, code });

  return new Response(oauthAppReturnHtml(appendCode(target, code)), {
    status: 200,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
});
