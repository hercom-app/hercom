import { getAuthUserId } from "@convex-dev/auth/server";
import { v } from "convex/values";
import { action } from "./_generated/server";
import { internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import {
  mpCreateCheckoutPreference,
  mpExternalReferenceIsPaid,
  newWalletTopUpExternalId,
} from "./lib/mercadopago";

type BeginTopUpResult = {
  orderDocId: Id<"walletTopUpOrders">;
  lyraOrderId: string;
  formToken: string;
  checkoutUrl: string;
  amountPen: number;
};

type FulfillTopUpResult = {
  credited: boolean;
  alreadyPaid?: boolean;
  balance?: number;
  reason?: "not_found" | "not_pending";
};

export const WALLET_TOP_UP_MIN_PEN = 10;
export const WALLET_TOP_UP_MAX_PEN = 500;

function normalizePen(amount: number): number {
  return Math.round(amount * 100) / 100;
}

function assertTopUpAmount(amountPen: number): number {
  const amount = normalizePen(amountPen);
  if (!Number.isFinite(amount) || amount < WALLET_TOP_UP_MIN_PEN) {
    throw new Error(`El monto mínimo de recarga es S/${WALLET_TOP_UP_MIN_PEN}.`);
  }
  if (amount > WALLET_TOP_UP_MAX_PEN) {
    throw new Error(`El monto máximo de recarga es S/${WALLET_TOP_UP_MAX_PEN}.`);
  }
  return amount;
}

/**
 * Inicia recarga: orden pendiente + preferencia Checkout Pro (Mercado Pago).
 */
export const beginTopUp = action({
  args: { amountPen: v.number() },
  handler: async (ctx, args): Promise<BeginTopUpResult> => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) {
      throw new Error("Inicia sesión como chofer.");
    }
    const ctxDriver = await ctx.runQuery(internal.walletTopUpOrders.getDriverByUser, { userId });
    if (ctxDriver === null) {
      throw new Error("Solo los choferes pueden recargar saldo.");
    }
    const amountPen = assertTopUpAmount(args.amountPen);
    const externalOrderId = newWalletTopUpExternalId();
    const email = ctxDriver.user.email?.trim() ?? "";

    const preference = await mpCreateCheckoutPreference({
      amountPen,
      externalReference: externalOrderId,
      ...(email !== "" ? { customerEmail: email } : {}),
    });

    const orderDocId = await ctx.runMutation(internal.walletTopUpOrders.insertPendingOrder, {
      driverId: ctxDriver.driver._id,
      userId,
      amountPen,
      lyraOrderId: externalOrderId,
      formToken: preference.preferenceId,
      ...(email !== "" ? { customerEmail: email } : {}),
    });

    return {
      orderDocId,
      lyraOrderId: externalOrderId,
      formToken: preference.preferenceId,
      checkoutUrl: preference.checkoutUrl,
      amountPen,
    };
  },
});

/**
 * Tras pagar en Mercado Pago, consulta el pago y acredita si está aprobado.
 */
export const fulfillTopUp = action({
  args: { orderDocId: v.id("walletTopUpOrders") },
  handler: async (ctx, args): Promise<FulfillTopUpResult> => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) {
      throw new Error("Inicia sesión como chofer.");
    }
    const ctxDriver = await ctx.runQuery(internal.walletTopUpOrders.getDriverByUser, { userId });
    if (ctxDriver === null) {
      throw new Error("Solo los choferes pueden recargar saldo.");
    }
    const order = await ctx.runQuery(internal.walletTopUpOrders.getOrderForDriver, {
      orderDocId: args.orderDocId,
      driverId: ctxDriver.driver._id,
    });
    if (order === null) {
      throw new Error("Orden de recarga no encontrada.");
    }
    if (order.status === "paid") {
      return await ctx.runMutation(internal.walletTopUpOrders.applyPaidOrder, {
        orderDocId: args.orderDocId,
      });
    }

    const paid = await mpExternalReferenceIsPaid(order.lyraOrderId);
    if (!paid) {
      throw new Error(
        "Mercado Pago aún no marca el pago como aprobado. Espera unos segundos e inténtalo de nuevo.",
      );
    }
    return await ctx.runMutation(internal.walletTopUpOrders.applyPaidOrder, {
      orderDocId: args.orderDocId,
    });
  },
});