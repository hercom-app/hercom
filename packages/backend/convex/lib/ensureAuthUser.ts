import type { Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";

const ROLES = new Set([
  "client",
  "driver",
  "admin",
  "superadmin",
  "hr",
  "operations",
]);

type AuthProfile = Record<string, unknown> & {
  email?: string;
  phone?: string;
  emailVerified?: boolean;
};

function text(value: unknown): string | undefined {
  if (typeof value !== "string") {
    return undefined;
  }
  const trimmed = value.trim();
  return trimmed === "" ? undefined : trimmed;
}

/** Campos que sí existen en `users`. Nada de `null`. */
function profileFields(profile: AuthProfile): {
  name?: string;
  email?: string;
  phone?: string;
  image?: string;
  emailVerificationTime?: number;
} {
  const name = text(profile.name);
  const emailRaw = text(profile.email);
  const email = emailRaw !== undefined ? emailRaw.toLowerCase() : undefined;
  const phone = text(profile.phone);
  const image = text(profile.image);
  return {
    ...(name !== undefined ? { name } : {}),
    ...(email !== undefined ? { email } : {}),
    ...(phone !== undefined ? { phone } : {}),
    ...(image !== undefined ? { image } : {}),
    ...(profile.emailVerified === true ? { emailVerificationTime: Date.now() } : {}),
  };
}

/**
 * Si borraron el documento de `users` y quedó la cuenta de Google,
 * el parche de Convex Auth revienta. Aquí se crea la persona de nuevo.
 */
export async function ensureAuthUser(
  ctx: MutationCtx,
  args: {
    existingUserId: Id<"users"> | null;
    profile: AuthProfile;
  },
): Promise<Id<"users">> {
  const fields = profileFields(args.profile);

  if (args.existingUserId !== null) {
    const existing = await ctx.db.get(args.existingUserId);
    if (existing !== null) {
      if (Object.keys(fields).length > 0) {
        await ctx.db.patch(args.existingUserId, fields);
      }
      return args.existingUserId;
    }
  }

  const emailRaw = text(args.profile.email);
  if (emailRaw !== undefined) {
    const email = emailRaw.toLowerCase();
    const lookups = emailRaw === email ? [email] : [emailRaw, email];
    for (const candidate of lookups) {
      const matches = await ctx.db
        .query("users")
        .withIndex("email", (q) => q.eq("email", candidate))
        .take(2);
      const only = matches.length === 1 ? matches[0] : undefined;
      if (only !== undefined) {
        if (Object.keys(fields).length > 0) {
          await ctx.db.patch(only._id, fields);
        }
        return only._id;
      }
    }
  }

  const roleRaw = args.profile.role;
  const role =
    typeof roleRaw === "string" && ROLES.has(roleRaw)
      ? (roleRaw as "client")
      : "client";

  return await ctx.db.insert("users", {
    ...fields,
    role,
  });
}
