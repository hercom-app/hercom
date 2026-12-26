"use node";

import { ConvexError, v } from "convex/values";
import { internalAction } from "./_generated/server";
import {
  normalizeSignInEmail,
  signInCodeEmailHtml,
  signInCodeEmailText,
} from "./lib/emailOtp";
import { appPassword, sendGmail } from "./lib/gmailSmtp";

/** Envía el código de 6 dígitos con el mismo Gmail de las cotizaciones. */
export const sendSignInCode = internalAction({
  args: {
    email: v.string(),
    code: v.string(),
  },
  handler: async (_ctx, args): Promise<void> => {
    const email = normalizeSignInEmail(args.email);
    if (email === null) {
      throw new ConvexError("Escribe un correo válido.");
    }
    if (!/^\d{6}$/.test(args.code)) {
      throw new ConvexError("No pudimos enviar el código. Intenta de nuevo.");
    }

    const user = process.env.GMAIL_SMTP_USER?.trim() ?? "";
    const pass = appPassword(process.env.GMAIL_SMTP_PASSWORD);
    if (user === "" || pass === "") {
      console.error(
        "authOtpMail: falta GMAIL_SMTP_USER o GMAIL_SMTP_PASSWORD en Convex.",
      );
      throw new ConvexError("No pudimos enviar el código. Intenta más tarde.");
    }

    const from = process.env.QUOTE_FROM_EMAIL?.trim() || `HERCOM <${user}>`;
    try {
      await sendGmail({
        user,
        pass,
        from,
        to: email,
        subject: "Tu código Hercom",
        text: signInCodeEmailText(args.code),
        html: signInCodeEmailHtml(args.code),
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Error SMTP";
      console.error("authOtpMail: Gmail rechazó el código", message);
      throw new ConvexError("No pudimos enviar el código. Intenta de nuevo.");
    }
  },
});
