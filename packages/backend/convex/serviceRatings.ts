import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import type { Id } from "./_generated/dataModel";
import type { MutationCtx } from "./_generated/server";
import type { Doc } from "./_generated/dataModel";
import { requireUser } from "./lib/auth";
import { resolveSelectedTags } from "./ratingTags";

function roundRating(average: number): number {
  return Math.round(average * 10) / 10;
}

function normalizeMoney(amount: number): number {
  return Math.round(amount * 100) / 100;
}

async function markDriverReceivedPayment(
  ctx: MutationCtx,
  service: Doc<"services">,
  method: "cash" | "yape" | "plin" | "card",
): Promise<void> {
  const existing = await ctx.db
    .query("payments")
    .withIndex("by_service", (q) => q.eq("serviceId", service._id))
    .unique();
  const now = Date.now();
  if (existing !== null) {
    await ctx.db.patch(existing._id, {
      method,
      driverReceivedAt: now,
      status: "paid",
      paidAt: now,
    });
    return;
  }
  const advanceAmount = service.advanceAmount ?? 0;
  const balanceDue = normalizeMoney(Math.max(service.totalPrice - advanceAmount, 0));
  await ctx.db.insert("payments", {
    serviceId: service._id,
    clientId: service.clientId,
    amount: balanceDue,
    method,
    status: "paid",
    driverReceivedAt: now,
    paidAt: now,
  });
}

/**
 * Cliente valora el viaje finalizado. Actualiza el promedio de estrellas del chofer.
 */
export const rateService = mutation({
  args: {
    serviceId: v.id("services"),
    score: v.number(),
    comment: v.optional(v.string()),
    tagIds: v.optional(v.array(v.id("ratingTags"))),
  },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    if (!Number.isInteger(args.score) || args.score < 1 || args.score > 5) {
      throw new ConvexError("La valoración debe ser entre 1 y 5 estrellas.");
    }

    const service = await ctx.db.get(args.serviceId);
    if (service === null) {
      throw new ConvexError("Servicio no encontrado.");
    }
    if (service.clientId !== user._id) {
      throw new ConvexError("No autorizado para valorar este servicio.");
    }
    if (service.status !== "finished") {
      throw new ConvexError("Solo puedes valorar un viaje ya finalizado.");
    }
    if (service.driverId === undefined) {
      throw new ConvexError("Este viaje no tiene chofer asignado.");
    }
    const driverId = service.driverId;

    const existing = await ctx.db
      .query("serviceRatings")
      .withIndex("by_service", (q) => q.eq("serviceId", service._id))
      .unique();
    if (existing !== null && existing.score !== undefined) {
      return service._id;
    }

    const comment = args.comment?.trim();
    const tags = await resolveSelectedTags(ctx, args.tagIds, "driver");
    const now = Date.now();
    if (existing !== null) {
      await ctx.db.patch(existing._id, {
        score: args.score,
        ...(comment !== undefined && comment !== "" ? { comment } : {}),
        ...(tags.ids.length > 0
          ? { clientTagIds: tags.ids, clientTagLabels: tags.labels }
          : {}),
        clientRatedAt: now,
      });
    } else {
      await ctx.db.insert("serviceRatings", {
        serviceId: service._id,
        clientId: user._id,
        driverId,
        score: args.score,
        ...(comment !== undefined && comment !== "" ? { comment } : {}),
        ...(tags.ids.length > 0
          ? { clientTagIds: tags.ids, clientTagLabels: tags.labels }
          : {}),
        clientRatedAt: now,
        createdAt: now,
      });
    }

    const ratings = await ctx.db
      .query("serviceRatings")
      .withIndex("by_driver", (q) => q.eq("driverId", driverId))
      .collect();
    const scored = ratings.filter((rating) => rating.score !== undefined);
    const average =
      scored.reduce((sum, rating) => sum + (rating.score as number), 0) /
      scored.length;
    await ctx.db.patch(driverId, {
      rating: roundRating(average),
    });

    return service._id;
  },
});

/**
 * Chofer valora al cliente tras finalizar el viaje.
 */
export const rateClientAsDriver = mutation({
  args: {
    serviceId: v.id("services"),
    score: v.number(),
    comment: v.optional(v.string()),
    tagIds: v.optional(v.array(v.id("ratingTags"))),
    /** Cómo le pagó el cliente el saldo del viaje. */
    paymentMethod: v.optional(
      v.union(v.literal("cash"), v.literal("yape"), v.literal("plin"), v.literal("card")),
    ),
  },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    if (!Number.isInteger(args.score) || args.score < 1 || args.score > 5) {
      throw new ConvexError("La valoración debe ser entre 1 y 5 estrellas.");
    }
    if (args.paymentMethod === undefined) {
      throw new ConvexError("Indica cómo te pagó el cliente.");
    }

    const service = await ctx.db.get(args.serviceId);
    if (service === null) {
      throw new ConvexError("Servicio no encontrado.");
    }
    if (service.driverId === undefined) {
      throw new ConvexError("Este viaje no tiene chofer asignado.");
    }
    const driver = await ctx.db.get(service.driverId);
    if (driver === null || driver.userId !== user._id) {
      throw new ConvexError("No autorizado para valorar este viaje.");
    }
    if (service.status !== "finished") {
      throw new ConvexError("Solo puedes valorar un viaje ya finalizado.");
    }

    const existing = await ctx.db
      .query("serviceRatings")
      .withIndex("by_service", (q) => q.eq("serviceId", service._id))
      .unique();
    if (existing !== null && existing.driverScore !== undefined) {
      return service._id;
    }

    const comment = args.comment?.trim();
    const tags = await resolveSelectedTags(ctx, args.tagIds, "client");
    const now = Date.now();
    if (existing !== null) {
      await ctx.db.patch(existing._id, {
        driverScore: args.score,
        ...(comment !== undefined && comment !== "" ? { driverComment: comment } : {}),
        ...(tags.ids.length > 0
          ? { driverTagIds: tags.ids, driverTagLabels: tags.labels }
          : {}),
        driverRatedAt: now,
      });
    } else {
      await ctx.db.insert("serviceRatings", {
        serviceId: service._id,
        clientId: service.clientId,
        driverId: service.driverId,
        driverScore: args.score,
        ...(comment !== undefined && comment !== "" ? { driverComment: comment } : {}),
        ...(tags.ids.length > 0
          ? { driverTagIds: tags.ids, driverTagLabels: tags.labels }
          : {}),
        driverRatedAt: now,
        createdAt: now,
      });
    }

    await markDriverReceivedPayment(ctx, service, args.paymentMethod);

    return service._id;
  },
});

/**
 * Valoración del cliente para un servicio (o null si aún no calificó).
 */
export const getForService = query({
  args: {
    serviceId: v.id("services"),
  },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const service = await ctx.db.get(args.serviceId);
    if (service === null || service.clientId !== user._id) {
      return null;
    }
    return await ctx.db
      .query("serviceRatings")
      .withIndex("by_service", (q) => q.eq("serviceId", service._id))
      .unique();
  },
});

/**
 * Viajes finalizados que esta persona aún no valoró.
 * Al volver a entrar, la app muestra la valoración pendiente.
 */
export const pendingForMe = query({
  args: {},
  handler: async (ctx) => {
    const user = await requireUser(ctx);

    let clientServiceId: Id<"services"> | null = null;
    let clientLabel: string | null = null;
    const asClient = await ctx.db
      .query("services")
      .withIndex("by_client", (q) => q.eq("clientId", user._id))
      .order("desc")
      .take(40);
    for (const service of asClient) {
      if (service.status !== "finished" || service.driverId === undefined) {
        continue;
      }
      const rating = await ctx.db
        .query("serviceRatings")
        .withIndex("by_service", (q) => q.eq("serviceId", service._id))
        .unique();
      if (rating === null || rating.score === undefined) {
        clientServiceId = service._id;
        clientLabel = `${service.origin.address} → ${service.destination.address}`;
        break;
      }
    }

    let driverServiceId: Id<"services"> | null = null;
    let driverLabel: string | null = null;
    const driver = await ctx.db
      .query("drivers")
      .withIndex("by_user", (q) => q.eq("userId", user._id))
      .unique();
    if (driver !== null) {
      const asDriver = await ctx.db
        .query("services")
        .withIndex("by_driver", (q) => q.eq("driverId", driver._id))
        .order("desc")
        .take(40);
      for (const service of asDriver) {
        if (service.status !== "finished") {
          continue;
        }
        const rating = await ctx.db
          .query("serviceRatings")
          .withIndex("by_service", (q) => q.eq("serviceId", service._id))
          .unique();
        if (rating === null || rating.driverScore === undefined) {
          driverServiceId = service._id;
          driverLabel = `${service.origin.address} → ${service.destination.address}`;
          break;
        }
      }
    }

    return {
      clientServiceId,
      clientLabel,
      driverServiceId,
      driverLabel,
    };
  },
});
