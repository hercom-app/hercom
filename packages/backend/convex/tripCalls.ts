import { ConvexError, v } from "convex/values";
import {
  internalMutation,
  mutation,
  query,
} from "./_generated/server";
import { internal } from "./_generated/api";
import type { Doc, Id } from "./_generated/dataModel";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import { getCurrentUser, requireUser } from "./lib/auth";
import {
  canPlaceTripCall,
  TRIP_CALL_RING_MS,
} from "./lib/tripCallWindow";
import { driverPhotoUrl } from "./lib/driverPublicPhoto";
import { createNotification } from "./notifications";

type CallEndReason = NonNullable<Doc<"serviceCalls">["endReason"]>;

async function assertTripParticipant(
  ctx: QueryCtx | MutationCtx,
  serviceId: Id<"services">,
) {
  const user = await requireUser(ctx);
  const service = await ctx.db.get(serviceId);
  if (service === null) {
    throw new ConvexError("Servicio no encontrado.");
  }
  const driver =
    service.driverId !== undefined ? await ctx.db.get(service.driverId) : null;
  const isClient = service.clientId === user._id;
  const isDriver = driver !== null && driver.userId === user._id;
  if (!isClient && !isDriver) {
    throw new ConvexError("No autorizado para esta llamada.");
  }
  if (driver === null) {
    throw new ConvexError("La llamada se habilita cuando el viaje tiene chofer.");
  }
  return { user, service, isClient, driver };
}

async function openCallsForService(
  ctx: QueryCtx | MutationCtx,
  serviceId: Id<"services">,
) {
  const calls = await ctx.db
    .query("serviceCalls")
    .withIndex("by_service", (q) => q.eq("serviceId", serviceId))
    .collect();
  return calls.filter((call) => call.status !== "ended");
}

async function deleteSignals(ctx: MutationCtx, callId: Id<"serviceCalls">) {
  const signals = await ctx.db
    .query("serviceCallSignals")
    .withIndex("by_call", (q) => q.eq("callId", callId))
    .collect();
  for (const signal of signals) {
    await ctx.db.delete(signal._id);
  }
}

async function endCall(
  ctx: MutationCtx,
  call: Doc<"serviceCalls">,
  reason: CallEndReason,
) {
  if (call.status === "ended") {
    return;
  }
  await ctx.db.patch(call._id, {
    status: "ended",
    endedAt: Date.now(),
    endReason: reason,
  });
  await deleteSignals(ctx, call._id);
}

/** Cierra cualquier llamada abierta del viaje. */
export async function endOpenCallsForService(
  ctx: MutationCtx,
  serviceId: Id<"services">,
  reason: CallEndReason,
) {
  const calls = await openCallsForService(ctx, serviceId);
  for (const call of calls) {
    await endCall(ctx, call, reason);
  }
}

async function peerName(
  ctx: QueryCtx,
  userId: Id<"users">,
): Promise<string> {
  const user = await ctx.db.get(userId);
  const name = user?.name?.trim();
  return name !== undefined && name !== "" ? name : "Hercom";
}

async function peerPhotoUrl(
  ctx: QueryCtx,
  serviceId: Id<"services">,
  peerUserId: Id<"users">,
): Promise<string | null> {
  const service = await ctx.db.get(serviceId);
  if (service === null) {
    return null;
  }
  const peerUser = await ctx.db.get(peerUserId);
  const driver =
    service.driverId !== undefined ? await ctx.db.get(service.driverId) : null;
  if (driver !== null && driver.userId === peerUserId) {
    return driverPhotoUrl(ctx, driver, peerUser);
  }
  if (peerUser?.selfieStorageId !== undefined) {
    return await ctx.storage.getUrl(peerUser.selfieStorageId);
  }
  return null;
}

export const getMineActive = query({
  args: {},
  handler: async (ctx) => {
    const user = await getCurrentUser(ctx);
    if (user === null) {
      return null;
    }
    const ringingIn = await ctx.db
      .query("serviceCalls")
      .withIndex("by_callee_status", (q) =>
        q.eq("calleeUserId", user._id).eq("status", "ringing"),
      )
      .collect();
    const activeIn = await ctx.db
      .query("serviceCalls")
      .withIndex("by_callee_status", (q) =>
        q.eq("calleeUserId", user._id).eq("status", "active"),
      )
      .collect();
    const ringingOut = await ctx.db
      .query("serviceCalls")
      .withIndex("by_caller_status", (q) =>
        q.eq("callerUserId", user._id).eq("status", "ringing"),
      )
      .collect();
    const activeOut = await ctx.db
      .query("serviceCalls")
      .withIndex("by_caller_status", (q) =>
        q.eq("callerUserId", user._id).eq("status", "active"),
      )
      .collect();
    const call =
      [...activeIn, ...activeOut, ...ringingIn, ...ringingOut][0] ?? null;
    if (call === null) {
      return null;
    }
    const mineIsCaller = call.callerUserId === user._id;
    const peerUserId = mineIsCaller ? call.calleeUserId : call.callerUserId;
    return {
      callId: call._id,
      serviceId: call.serviceId,
      status: call.status,
      role: mineIsCaller ? ("caller" as const) : ("callee" as const),
      peerName: await peerName(ctx, peerUserId),
      peerPhotoUrl: await peerPhotoUrl(ctx, call.serviceId, peerUserId),
      createdAt: call.createdAt,
      answeredAt: call.answeredAt,
    };
  },
});

export const getIceServers = query({
  args: {},
  handler: async (ctx) => {
    const user = await getCurrentUser(ctx);
    if (user === null) {
      return [];
    }
    const servers: Array<{
      urls: string;
      username?: string;
      credential?: string;
    }> = [{ urls: "stun:stun.l.google.com:19302" }];
    const turnUrl = process.env.TURN_URL?.trim();
    const turnUser = process.env.TURN_USERNAME?.trim();
    const turnCredential = process.env.TURN_CREDENTIAL?.trim();
    if (
      turnUrl !== undefined &&
      turnUrl !== "" &&
      turnUser !== undefined &&
      turnUser !== "" &&
      turnCredential !== undefined &&
      turnCredential !== ""
    ) {
      for (const urls of turnUrl.split(",")) {
        const trimmed = urls.trim();
        if (trimmed !== "") {
          servers.push({
            urls: trimmed,
            username: turnUser,
            credential: turnCredential,
          });
        }
      }
    }
    return servers;
  },
});

export const listSignals = query({
  args: {
    callId: v.id("serviceCalls"),
  },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const call = await ctx.db.get(args.callId);
    if (call === null) {
      return [];
    }
    if (call.callerUserId !== user._id && call.calleeUserId !== user._id) {
      throw new ConvexError("No autorizado para esta llamada.");
    }
    return await ctx.db
      .query("serviceCallSignals")
      .withIndex("by_call", (q) => q.eq("callId", args.callId))
      .order("asc")
      .take(400);
  },
});

export const start = mutation({
  args: {
    serviceId: v.id("services"),
  },
  handler: async (ctx, args) => {
    const { user, service, isClient, driver } = await assertTripParticipant(
      ctx,
      args.serviceId,
    );
    if (!canPlaceTripCall(service.status)) {
      throw new ConvexError("La llamada se cierra cuando empieza el viaje.");
    }
    const open = await openCallsForService(ctx, service._id);
    if (open.length > 0) {
      throw new ConvexError("Ya hay una llamada en este viaje.");
    }
    const calleeUserId = isClient ? driver.userId : service.clientId;
    const callId = await ctx.db.insert("serviceCalls", {
      serviceId: service._id,
      callerUserId: user._id,
      calleeUserId,
      callerRole: isClient ? "client" : "driver",
      status: "ringing",
      createdAt: Date.now(),
    });
    await ctx.scheduler.runAfter(
      TRIP_CALL_RING_MS,
      internal.tripCalls.expireIfStillRinging,
      { callId },
    );
    await createNotification(ctx, {
      userId: calleeUserId,
      type: "trip_call",
      title: isClient ? "Llamada del cliente" : "Llamada del chofer",
      message: "Te están llamando por Hercom. Abre la app para contestar.",
      serviceId: service._id,
    });
    return callId;
  },
});

export const accept = mutation({
  args: {
    callId: v.id("serviceCalls"),
  },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const call = await ctx.db.get(args.callId);
    if (call === null) {
      throw new ConvexError("Llamada no encontrada.");
    }
    if (call.calleeUserId !== user._id) {
      throw new ConvexError("No autorizado para esta llamada.");
    }
    if (call.status !== "ringing") {
      throw new ConvexError("Esta llamada ya no está disponible.");
    }
    const service = await ctx.db.get(call.serviceId);
    if (service === null || !canPlaceTripCall(service.status)) {
      await endCall(ctx, call, "trip_started");
      throw new ConvexError("La llamada se cierra cuando empieza el viaje.");
    }
    await ctx.db.patch(call._id, {
      status: "active",
      answeredAt: Date.now(),
    });
    return call._id;
  },
});

export const reject = mutation({
  args: {
    callId: v.id("serviceCalls"),
  },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const call = await ctx.db.get(args.callId);
    if (call === null) {
      return null;
    }
    if (call.calleeUserId !== user._id) {
      throw new ConvexError("No autorizado para esta llamada.");
    }
    await endCall(ctx, call, "rejected");
    return call._id;
  },
});

export const hangup = mutation({
  args: {
    callId: v.id("serviceCalls"),
  },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const call = await ctx.db.get(args.callId);
    if (call === null) {
      return null;
    }
    if (call.callerUserId !== user._id && call.calleeUserId !== user._id) {
      throw new ConvexError("No autorizado para esta llamada.");
    }
    await endCall(
      ctx,
      call,
      call.status === "ringing" && call.callerUserId === user._id
        ? "missed"
        : "hangup",
    );
    return call._id;
  },
});

export const sendSignal = mutation({
  args: {
    callId: v.id("serviceCalls"),
    kind: v.union(v.literal("offer"), v.literal("answer"), v.literal("ice")),
    payload: v.string(),
  },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const call = await ctx.db.get(args.callId);
    if (call === null || call.status === "ended") {
      throw new ConvexError("Esta llamada ya no está disponible.");
    }
    if (call.callerUserId !== user._id && call.calleeUserId !== user._id) {
      throw new ConvexError("No autorizado para esta llamada.");
    }
    if (args.payload.length < 2 || args.payload.length > 20_000) {
      throw new ConvexError("No se pudo conectar la llamada.");
    }
    await ctx.db.insert("serviceCallSignals", {
      callId: call._id,
      fromUserId: user._id,
      kind: args.kind,
      payload: args.payload,
      createdAt: Date.now(),
    });
    return true;
  },
});

export const expireIfStillRinging = internalMutation({
  args: {
    callId: v.id("serviceCalls"),
  },
  handler: async (ctx, args) => {
    const call = await ctx.db.get(args.callId);
    if (call === null || call.status !== "ringing") {
      return null;
    }
    if (Date.now() - call.createdAt < TRIP_CALL_RING_MS) {
      return null;
    }
    await endCall(ctx, call, "missed");
    return call._id;
  },
});

export const sweepStaleCalls = internalMutation({
  args: {},
  handler: async (ctx) => {
    const now = Date.now();
    let ended = 0;
    const ringing = await ctx.db
      .query("serviceCalls")
      .withIndex("by_status", (q) => q.eq("status", "ringing"))
      .collect();
    for (const call of ringing) {
      if (now - call.createdAt >= TRIP_CALL_RING_MS) {
        await endCall(ctx, call, "missed");
        ended += 1;
      }
    }
    return { ended };
  },
});
