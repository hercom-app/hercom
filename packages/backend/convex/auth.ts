import Google from "@auth/core/providers/google";
import { Password } from "@convex-dev/auth/providers/Password";
import { convexAuth } from "@convex-dev/auth/server";
import { HercomEmailOtp } from "./HercomEmailOtp";
import { ensureAuthUser } from "./lib/ensureAuthUser";
import { googleUserProfile } from "./lib/googleUserProfile";

/**
 * Perfil por defecto al registrarse con email/contraseña.
 * El rol "admin" se asigna manualmente (users.setRole).
 */
const ProviderPassword = Password({
  profile(params) {
    const name = params.name as string | undefined;
    const phone = params.phone as string | undefined;
    return {
      email: params.email as string,
      role: "client" as const,
      ...(name !== undefined ? { name } : {}),
      ...(phone !== undefined ? { phone } : {}),
    };
  },
});

/**
 * Google OAuth (Gmail). El email de Google se guarda en users.email.
 * La cuenta OAuth se vincula en authAccounts (tabla interna de Convex Auth).
 */
const ProviderGoogle = Google({
  profile(profile) {
    return googleUserProfile(profile);
  },
});

export const { auth, signIn, signOut, store, isAuthenticated } = convexAuth({
  providers: [ProviderPassword, ProviderGoogle, HercomEmailOtp],
  callbacks: {
    async createOrUpdateUser(ctx, args) {
      return await ensureAuthUser(ctx, {
        existingUserId: args.existingUserId,
        profile: args.profile,
      });
    },
    /**
     * Permite volver a la app web (Vite) o a Expo Go / build nativo tras OAuth.
     */
    async redirect({ redirectTo }) {
      if (redirectTo === undefined) {
        return redirectTo;
      }
      const allowed =
        redirectTo.startsWith("http://localhost:") ||
        redirectTo.startsWith("https://localhost:") ||
        redirectTo.startsWith("https://lovable-kudu-343.convex.site/oauth-app-return") ||
        redirectTo.startsWith("choferes://") ||
        redirectTo.startsWith("exp://") ||
        redirectTo.startsWith("exps://") ||
        redirectTo.startsWith("exp+choferes://");
      if (allowed) {
        return redirectTo;
      }
      throw new Error(`redirectTo no permitido: ${redirectTo}`);
    },
  },
});
