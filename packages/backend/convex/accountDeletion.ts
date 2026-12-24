import { ConvexError } from "convex/values";
import { mutation } from "./_generated/server";
import type { Id } from "./_generated/dataModel";
import type { MutationCtx } from "./_generated/server";
import { requireUser } from "./lib/auth";

const ACTIVE_STATUSES = new Set([
  "pending",
  "assigned",
  "heading_to_pickup",
  "arrived_pickup",
  "in_progress",
  "arrived_destination",
  "en_route",
]);

async function deleteStorage(ctx: MutationCtx, storageId: Id<"_storage"> | undefined) {
  if (storageId === undefined) {
    return;
  }
  try {
    await ctx.storage.delete(storageId);
  } catch {
    // El archivo ya no está.
  }
}

async function deleteAuthForUser(ctx: MutationCtx, userId: Id<"users">) {
  const accounts = (await ctx.db.query("authAccounts").collect()).filter(
    (account) => account.userId === userId,
  );
  const sessions = await ctx.db
    .query("authSessions")
    .withIndex("userId", (q) => q.eq("userId", userId))
    .collect();
  for (const session of sessions) {
    const tokens = await ctx.db
      .query("authRefreshTokens")
      .withIndex("sessionId", (q) => q.eq("sessionId", session._id))
      .collect();
    for (const token of tokens) {
      await ctx.db.delete(token._id);
    }
    await ctx.db.delete(session._id);
  }
  for (const account of accounts) {
    const codes = await ctx.db
      .query("authVerificationCodes")
      .withIndex("accountId", (q) => q.eq("accountId", account._id))
      .collect();
    for (const code of codes) {
      await ctx.db.delete(code._id);
    }
    await ctx.db.delete(account._id);
  }
}

/**
 * El titular borra su cuenta de cliente o chofer.
 * Los viajes quedan sin datos personales, por el plazo legal de conservación.
 */
export const deleteMyAccount = mutation({
  args: {},
  handler: async (ctx) => {
    const user = await requireUser(ctx);
    if (user.role !== "client" && user.role !== "driver") {
      throw new ConvexError("Esta cuenta se elimina desde el panel interno.");
    }

    const clientServices = await ctx.db
      .query("services")
      .withIndex("by_client", (q) => q.eq("clientId", user._id))
      .collect();
    if (clientServices.some((service) => ACTIVE_STATUSES.has(service.status))) {
      throw new ConvexError("Termina o cancela el viaje activo antes de eliminar la cuenta.");
    }

    const driver = await ctx.db
      .query("drivers")
      .withIndex("by_user", (q) => q.eq("userId", user._id))
      .unique();
    if (driver !== null) {
      const driverServices = await ctx.db
        .query("services")
        .withIndex("by_driver", (q) => q.eq("driverId", driver._id))
        .collect();
      if (driverServices.some((service) => ACTIVE_STATUSES.has(service.status))) {
        throw new ConvexError("Termina el viaje activo antes de eliminar la cuenta.");
      }
      const wallet = await ctx.db
        .query("driverWallets")
        .withIndex("by_driver", (q) => q.eq("driverId", driver._id))
        .unique();
      if (wallet !== null && (wallet.balance ?? 0) !== 0) {
        throw new ConvexError(
          "Tu billetera tiene saldo. Pide el cierre en el chat de soporte de esta pantalla y, cuando el saldo quede en cero, vuelve a eliminar la cuenta.",
        );
      }
    }

    await deleteStorage(ctx, user.selfieStorageId);

    for (const service of clientServices) {
      await ctx.db.patch(service._id, {
        passengerName: undefined,
        passengerPhone: undefined,
      });
      const tracking = await ctx.db
        .query("serviceTracking")
        .withIndex("by_service", (q) => q.eq("serviceId", service._id))
        .unique();
      if (tracking !== null) {
        await ctx.db.patch(tracking._id, {
          shareToken: `deleted_${service._id}_${Date.now()}`,
        });
      }
    }

    const places = await ctx.db
      .query("savedPlaces")
      .withIndex("by_user", (q) => q.eq("userId", user._id))
      .collect();
    for (const place of places) {
      await ctx.db.delete(place._id);
    }

    const notes = await ctx.db
      .query("notifications")
      .withIndex("by_user", (q) => q.eq("userId", user._id))
      .collect();
    for (const note of notes) {
      await ctx.db.delete(note._id);
    }

    const threads = await ctx.db
      .query("supportThreads")
      .withIndex("by_user", (q) => q.eq("userId", user._id))
      .collect();
    for (const thread of threads) {
      const messages = await ctx.db
        .query("supportMessages")
        .withIndex("by_thread", (q) => q.eq("threadId", thread._id))
        .collect();
      for (const message of messages) {
        await ctx.db.delete(message._id);
      }
      await ctx.db.delete(thread._id);
    }

    const applications = await ctx.db
      .query("driverApplications")
      .withIndex("by_user", (q) => q.eq("userId", user._id))
      .collect();
    for (const application of applications) {
      for (const photoId of application.licensePhotoIds) {
        await deleteStorage(ctx, photoId);
      }
      await deleteStorage(ctx, application.licensePdfId);
      await deleteStorage(ctx, application.culPdfId);
      await deleteStorage(ctx, application.conductorRecordPdfId);
      await ctx.db.delete(application._id);
    }

    if (driver !== null) {
      await deleteStorage(ctx, driver.publicPhotoStorageId);
      await ctx.db.patch(driver._id, {
        status: "offline",
        fullName: "Cuenta eliminada",
        dni: undefined,
        yape: undefined,
        plin: undefined,
        bankAccount1: undefined,
        bankAccount2: undefined,
        bankAccount3: undefined,
        lastLat: undefined,
        lastLng: undefined,
        lastLocationAt: undefined,
        publicPhotoStorageId: undefined,
        aboutMe: undefined,
      });
    }

    const errorReports = await ctx.db
      .query("appErrorReports")
      .withIndex("by_user", (q) => q.eq("userId", user._id))
      .collect();
    for (const report of errorReports) {
      await ctx.db.delete(report._id);
    }

    await deleteAuthForUser(ctx, user._id);

    await ctx.db.replace(user._id, {
      role: user.role,
      name: "Cuenta eliminada",
    });

    return { deleted: true };
  },
});
