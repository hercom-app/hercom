import { Email } from "@convex-dev/auth/providers/Email";
import { ConvexError } from "convex/values";
import { internal } from "./_generated/api";
import type { ActionCtx } from "./_generated/server";
import {
  EMAIL_OTP_MAX_AGE_S,
  HERCOM_EMAIL_OTP_ID,
  generateSixDigitCode,
  normalizeSignInEmail,
} from "./lib/emailOtp";

async function sendHercomSignInCode(
  params: { identifier: string; token: string },
  ctx: ActionCtx,
): Promise<void> {
  const email = normalizeSignInEmail(params.identifier);
  if (email === null) {
    throw new ConvexError("Escribe un correo válido.");
  }
  await ctx.runAction(internal.authOtpMail.sendSignInCode, {
    email,
    code: params.token,
  });
}

/**
 * Entrada con correo: Convex Auth manda un código de 6 dígitos
 * y el Gmail de Hercom lo entrega.
 */
export const HercomEmailOtp = Email({
  id: HERCOM_EMAIL_OTP_ID,
  maxAge: EMAIL_OTP_MAX_AGE_S,
  async generateVerificationToken() {
    return generateSixDigitCode();
  },
  sendVerificationRequest:
    sendHercomSignInCode as unknown as NonNullable<
      Parameters<typeof Email>[0]["sendVerificationRequest"]
    >,
});
