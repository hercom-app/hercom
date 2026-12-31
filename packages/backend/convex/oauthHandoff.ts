import { v } from "convex/values";
import { internalMutation, query } from "./_generated/server";

const HANDOFF_TTL_MS = 5 * 60 * 1000;

function isValidNonce(nonce: string): boolean {
  return /^[A-Za-z0-9_-]{16,80}$/.test(nonce);
}

/** Guarda el código que Convex Auth acaba de emitir, indexado por nonce. */
export const save = internalMutation({
  args: {
    nonce: v.string(),
    code: v.string(),
  },
  handler: async (ctx, args) => {
    const nonce = args.nonce.trim();
    const code = args.code.trim();
    if (!isValidNonce(nonce) || code === "") {
      return null;
    }

    const existing = await ctx.db
      .query("oauthHandoffs")
      .withIndex("by_nonce", (q) => q.eq("nonce", nonce))
      .unique();
    if (existing !== null) {
      await ctx.db.delete(existing._id);
    }

    await ctx.db.insert("oauthHandoffs", {
      nonce,
      code,
      expirationTime: Date.now() + HANDOFF_TTL_MS,
    });
    return null;
  },
});

/** La app consulta este código mientras espera el regreso de Google. */
export const get = query({
  args: {
    nonce: v.string(),
  },
  handler: async (ctx, args) => {
    const nonce = args.nonce.trim();
    if (!isValidNonce(nonce)) {
      return null;
    }
    const row = await ctx.db
      .query("oauthHandoffs")
      .withIndex("by_nonce", (q) => q.eq("nonce", nonce))
      .unique();
    if (row === null || row.expirationTime < Date.now()) {
      return null;
    }
    return row.code;
  },
});
