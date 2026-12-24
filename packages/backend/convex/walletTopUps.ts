import { getAuthUserId } from "@convex-dev/auth/server";
import { ConvexError, v } from "convex/values";
import { action } from "./_generated/server";
import { internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import {
  mpCreateCheckoutPreference,
  mpExternalReferencePaymentStatus,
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
  paymentStatus?: "approved" | "pending" | "not_found";
  reason?: "not_found" | "not_pending";
};

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

export const WALLET_TOP_UP_MIN_PEN = 10;
export const WALLET_TOP_UP_MAX_PEN = 100;

function normalizePen(amount: number): number {
  return Math.round(amount * 100) / 100;
}

function assertTopUpAmount(amountPen: number): number {
  const amount = normalizePen(amountPen);
  if (!Number.isFinite(amount) || amount < WALLET_TOP_UP_MIN_PEN) {
    throw new ConvexError(`El monto mínimo de recarga es S/${WALLET_TOP_UP_MIN_PEN}.`);
  }
  if (amount > WALLET_TOP_UP_MAX_PEN) {
    throw new ConvexError(`El monto máximo de recarga es S/${WALLET_TOP_UP_MAX_PEN}.`);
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
      throw new ConvexError("Inicia sesión como chofer.");
    }
    const ctxDriver = await ctx.runQuery(internal.walletTopUpOrders.getDriverByUser, { userId });
    if (ctxDriver === null) {
      throw new ConvexError("Solo los choferes pueden recargar saldo.");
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
      throw new ConvexError("Inicia sesión como chofer.");
    }
    const ctxDriver = await ctx.runQuery(internal.walletTopUpOrders.getDriverByUser, { userId });
    if (ctxDriver === null) {
      throw new ConvexError("Solo los choferes pueden recargar saldo.");
    }
    const order = await ctx.runQuery(internal.walletTopUpOrders.getOrderForDriver, {
      orderDocId: args.orderDocId,
      driverId: ctxDriver.driver._id,
    });
    if (order === null) {
      throw new ConvexError("Orden de recarga no encontrada.");
    }
    if (order.status === "paid") {
      const paidAlready = await ctx.runMutation(internal.walletTopUpOrders.applyPaidOrder, {
        orderDocId: args.orderDocId,
      });
      return { ...paidAlready, paymentStatus: "approved" as const };
    }

    let sawPending = false;
    for (let attempt = 0; attempt < 2; attempt += 1) {
      if (attempt > 0) {
        await sleep(1500);
      }

      const refreshed = await ctx.runQuery(internal.walletTopUpOrders.getOrderForDriver, {
        orderDocId: args.orderDocId,
        driverId: ctxDriver.driver._id,
      });
      if (refreshed === null) {
        throw new ConvexError("Orden de recarga no encontrada.");
      }
      if (refreshed.status === "paid") {
        const paidAlready = await ctx.runMutation(internal.walletTopUpOrders.applyPaidOrder, {
          orderDocId: args.orderDocId,
        });
        return { ...paidAlready, paymentStatus: "approved" as const };
      }

      const mpStatus = await mpExternalReferencePaymentStatus(refreshed.lyraOrderId);
      if (mpStatus === "approved") {
        const credited = await ctx.runMutation(internal.walletTopUpOrders.applyPaidOrder, {
          orderDocId: args.orderDocId,
        });
        return { ...credited, paymentStatus: "approved" as const };
      }
      if (mpStatus === "pending") {
        sawPending = true;
      }
    }

    if (sawPending) {
      return {
        credited: false,
        paymentStatus: "pending",
        reason: "not_pending",
      };
    }

    return {
      credited: false,
      paymentStatus: "not_found",
      reason: "not_found",
    };
  },
});