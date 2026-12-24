import { ConvexError } from "convex/values";

export type MpPreferenceResponse = {
  id?: string;
  init_point?: string;
  sandbox_init_point?: string;
};

export type MpPayment = {
  id?: number;
  status?: string;
  external_reference?: string;
  transaction_amount?: number;
};

function mpAccessToken(): string {
  const token = process.env.MERCADOPAGO_ACCESS_TOKEN;
  if (token === undefined || token === "") {
    throw new ConvexError("No se pudo iniciar la recarga. Inténtalo de nuevo.");
  }
  return token;
}

export function convexPublicSiteUrl(): string {
  const siteUrl =
    process.env.CONVEX_SITE_URL?.replace(/\/$/, "") ??
    process.env.SITE_URL?.replace(/\/$/, "");
  if (siteUrl === undefined || siteUrl === "") {
    throw new ConvexError("No se pudo iniciar la recarga. Inténtalo de nuevo.");
  }
  return siteUrl;
}

export function newWalletTopUpExternalId(): string {
  return `hercom-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

const MP_FETCH_TIMEOUT_MS = 8000;

async function mpFetch(url: string, init?: RequestInit): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), MP_FETCH_TIMEOUT_MS);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      throw new ConvexError("Mercado Pago no respondió a tiempo. Inténtalo de nuevo.");
    }
    throw new ConvexError("No se pudo conectar con Mercado Pago. Inténtalo de nuevo.");
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Checkout Pro: preferencia de pago (redirección a Mercado Pago — Yape, tarjeta, etc.).
 */
export async function mpCreateCheckoutPreference(args: {
  amountPen: number;
  externalReference: string;
  customerEmail?: string;
}): Promise<{ preferenceId: string; checkoutUrl: string }> {
  const notificationUrl = `${convexPublicSiteUrl()}/mercadopago/webhook`;
  const backUrl = "choferes://checkout/wallet";

  const body: Record<string, unknown> = {
    items: [
      {
        title: "Recarga billetera Hercom",
        quantity: 1,
        unit_price: args.amountPen,
        currency_id: "PEN",
      },
    ],
    external_reference: args.externalReference,
    notification_url: notificationUrl,
    back_urls: {
      success: backUrl,
      failure: backUrl,
      pending: backUrl,
    },
    auto_return: "approved",
    statement_descriptor: "HERCOM RECARGA",
  };
  if (args.customerEmail !== undefined && args.customerEmail !== "") {
    body.payer = { email: args.customerEmail };
  }

  const response = await mpFetch("https://api.mercadopago.com/checkout/preferences", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${mpAccessToken()}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  const json = (await response.json()) as MpPreferenceResponse & { message?: string };
  if (!response.ok) {
    throw new ConvexError("No se pudo iniciar la recarga. Inténtalo de nuevo.");
  }

  const preferSandbox =
    (process.env.MERCADOPAGO_CHECKOUT_URL ?? "init_point").toLowerCase() ===
    "sandbox_init_point";
  const checkoutUrl = preferSandbox
    ? (json.sandbox_init_point ?? json.init_point)
    : (json.init_point ?? json.sandbox_init_point);

  if (json.id === undefined || json.id === "" || checkoutUrl === undefined || checkoutUrl === "") {
    throw new ConvexError("Mercado Pago no devolvió enlace de pago.");
  }

  return { preferenceId: json.id, checkoutUrl };
}

export async function mpGetPayment(paymentId: string): Promise<MpPayment> {
  const response = await mpFetch(`https://api.mercadopago.com/v1/payments/${paymentId}`, {
    headers: { Authorization: `Bearer ${mpAccessToken()}` },
  });
  const json = (await response.json()) as MpPayment & { message?: string };
  if (!response.ok) {
    throw new ConvexError("No se pudo confirmar el pago. Inténtalo de nuevo.");
  }
  return json;
}

async function mpSearchPaymentsByExternalReference(
  externalReference: string,
): Promise<MpPayment[]> {
  const url = new URL("https://api.mercadopago.com/v1/payments/search");
  url.searchParams.set("external_reference", externalReference);
  url.searchParams.set("sort", "date_created");
  url.searchParams.set("criteria", "desc");

  const response = await mpFetch(url.toString(), {
    headers: { Authorization: `Bearer ${mpAccessToken()}` },
  });
  const json = (await response.json()) as {
    results?: MpPayment[];
    message?: string;
  };
  if (!response.ok) {
    throw new ConvexError("No se pudo confirmar el pago. Inténtalo de nuevo.");
  }
  return json.results ?? [];
}

/** Último pago asociado al external_reference (más reciente primero). */
export async function mpLatestPaymentForExternalReference(
  externalReference: string,
): Promise<MpPayment | null> {
  const results = await mpSearchPaymentsByExternalReference(externalReference);
  return results[0] ?? null;
}

export type MpExternalPaymentStatus = "approved" | "pending" | "none";

export async function mpExternalReferencePaymentStatus(
  externalReference: string,
): Promise<MpExternalPaymentStatus> {
  const payment = await mpLatestPaymentForExternalReference(externalReference);
  if (payment === null) {
    return "none";
  }
  if (payment.status === "approved") {
    return "approved";
  }
  if (payment.status === "pending" || payment.status === "in_process") {
    return "pending";
  }
  return "none";
}

/** Consulta pagos por external_reference (respaldo al cerrar el navegador). */
export async function mpExternalReferenceIsPaid(externalReference: string): Promise<boolean> {
  const results = await mpSearchPaymentsByExternalReference(externalReference);
  return results.some((payment) => payment.status === "approved");
}