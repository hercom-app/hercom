import type { ActionCtx } from "./_generated/server";
import { httpAction } from "./_generated/server";
import { internal } from "./_generated/api";
import { mpGetPayment } from "./lib/mercadopago";

async function tryCreditPayment(ctx: ActionCtx, paymentId: string): Promise<void> {
  const payment = await mpGetPayment(paymentId);
  if (payment.status !== "approved") {
    return;
  }
  const externalRef = payment.external_reference?.trim();
  if (externalRef === undefined || externalRef === "") {
    return;
  }
  const order = await ctx.runQuery(internal.walletTopUpOrders.getOrderForCheckout, {
    lyraOrderId: externalRef,
  });
  if (order === null || order.status !== "pending") {
    return;
  }
  await ctx.runMutation(internal.walletTopUpOrders.applyPaidOrder, {
    orderDocId: order._id,
  });
}

/** Webhooks Checkout Pro (tema `payment`). */
export const mercadopagoWebhook = httpAction(async (ctx, request) => {
  try {
    if (request.method === "GET" || request.method === "POST") {
      const url = new URL(request.url);
      const topic =
        url.searchParams.get("topic")?.trim() ??
        url.searchParams.get("type")?.trim() ??
        "";
      let paymentId =
        url.searchParams.get("id")?.trim() ??
        url.searchParams.get("data.id")?.trim() ??
        "";

      if (paymentId === "" && request.method === "POST") {
        const raw = await request.text();
        if (raw !== "") {
          try {
            const body = JSON.parse(raw) as {
              type?: string;
              data?: { id?: string | number };
            };
            const bodyType = body.type ?? "";
            if (bodyType === "payment" || bodyType.includes("payment")) {
              paymentId =
                body.data?.id !== undefined ? String(body.data.id) : "";
            }
          } catch {
            /* not JSON */
          }
        }
      }

      const isPaymentTopic =
        topic === "" || topic === "payment" || topic.includes("payment");
      if (isPaymentTopic && paymentId !== "") {
        await tryCreditPayment(ctx, paymentId);
      }
    }
  } catch {
    /* MP reintenta; evitamos 500 salvo errores graves */
  }
  return new Response("OK", { status: 200 });
});