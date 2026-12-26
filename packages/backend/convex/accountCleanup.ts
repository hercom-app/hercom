import { v } from "convex/values";
import type { Id } from "./_generated/dataModel";
import type { MutationCtx } from "./_generated/server";
import { internalMutation } from "./_generated/server";

const ORPHAN_USER_ID = "m570dw24bqm9yvgyscmrvzxc6x8g4ks9";

async function deleteCallsForService(
  ctx: MutationCtx,
  serviceId: Id<"services">,
) {
  const calls = await ctx.db
    .query("serviceCalls")
    .withIndex("by_service", (q) => q.eq("serviceId", serviceId))
    .collect();
  for (const call of calls) {
    const signals = await ctx.db
      .query("serviceCallSignals")
      .withIndex("by_call", (q) => q.eq("callId", call._id))
      .collect();
    for (const signal of signals) {
      await ctx.db.delete(signal._id);
    }
    await ctx.db.delete(call._id);
  }
}

async function deleteByService(ctx: MutationCtx, serviceId: Id<"services">) {
  const offers = await ctx.db
    .query("serviceOffers")
    .withIndex("by_service", (q) => q.eq("serviceId", serviceId))
    .collect();
  for (const row of offers) {
    await ctx.db.delete(row._id);
  }
  const extensions = await ctx.db
    .query("serviceExtensionRequests")
    .withIndex("by_service", (q) => q.eq("serviceId", serviceId))
    .collect();
  for (const row of extensions) {
    await ctx.db.delete(row._id);
  }
  const payments = await ctx.db
    .query("payments")
    .withIndex("by_service", (q) => q.eq("serviceId", serviceId))
    .collect();
  for (const row of payments) {
    await ctx.db.delete(row._id);
  }
  const ratings = await ctx.db
    .query("serviceRatings")
    .withIndex("by_service", (q) => q.eq("serviceId", serviceId))
    .collect();
  for (const row of ratings) {
    await ctx.db.delete(row._id);
  }
  const checklists = await ctx.db
    .query("serviceVehicleChecklists")
    .withIndex("by_service", (q) => q.eq("serviceId", serviceId))
    .collect();
  for (const row of checklists) {
    await ctx.db.delete(row._id);
  }
  const tracking = await ctx.db
    .query("serviceTracking")
    .withIndex("by_service", (q) => q.eq("serviceId", serviceId))
    .collect();
  for (const row of tracking) {
    await ctx.db.delete(row._id);
  }
  const archives = await ctx.db
    .query("serviceRouteArchives")
    .withIndex("by_service", (q) => q.eq("serviceId", serviceId))
    .collect();
  for (const row of archives) {
    await ctx.db.delete(row._id);
  }
  const messages = await ctx.db
    .query("serviceMessages")
    .withIndex("by_service", (q) => q.eq("serviceId", serviceId))
    .collect();
  for (const row of messages) {
    await ctx.db.delete(row._id);
  }
  await ctx.db.delete(serviceId);
}

/**
 * Borra todos los viajes y deja a los choferes en `available`.
 * `npx convex run accountCleanup:resetAllTrips '{"confirm":"RESET_ALL_TRIPS_HERCOM"}' --prod`
 */
export const resetAllTrips = internalMutation({
  args: { confirm: v.literal("RESET_ALL_TRIPS_HERCOM") },
  handler: async (ctx) => {
    const services = await ctx.db.query("services").collect();
    for (const service of services) {
      await deleteCallsForService(ctx, service._id);
      await deleteByService(ctx, service._id);
    }

    const drivers = await ctx.db.query("drivers").collect();
    let driversSetAvailable = 0;
    for (const driver of drivers) {
      if (driver.status !== "available") {
        await ctx.db.patch(driver._id, { status: "available" });
        driversSetAvailable += 1;
      }
    }

    const notifications = await ctx.db.query("notifications").collect();
    let deletedNotifications = 0;
    for (const note of notifications) {
      if (note.serviceId !== undefined) {
        await ctx.db.delete(note._id);
        deletedNotifications += 1;
      }
    }

    return {
      deletedServices: services.length,
      driversTotal: drivers.length,
      driversSetAvailable,
      deletedNotifications,
    };
  },
});

/**
 * Borra a una persona de prueba y la cuenta de Google huérfana
 * para que pueda volver a entrar.
 * `npx convex run accountCleanup:purgePerson --prod`
 */
export const purgePerson = internalMutation({
  args: {
    confirm: v.literal("PURGE_HERCOM_DESARROLLO"),
    email: v.string(),
  },
  handler: async (ctx, args) => {
    const email = args.email.trim().toLowerCase();
    const orphan = ctx.db.normalizeId("users", ORPHAN_USER_ID);
    const byEmail = await ctx.db
      .query("users")
      .withIndex("email", (q) => q.eq("email", email))
      .collect();
    const userIds = new Set<Id<"users">>(byEmail.map((user) => user._id));
    if (orphan !== null) {
      userIds.add(orphan);
    }

    const accounts = (await ctx.db.query("authAccounts").collect()).filter(
      (account) =>
        userIds.has(account.userId) ||
        account.emailVerified?.trim().toLowerCase() === email,
    );
    for (const account of accounts) {
      userIds.add(account.userId);
    }

    let deletedSessions = 0;
    let deletedRefreshTokens = 0;
    for (const userId of userIds) {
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
          deletedRefreshTokens += 1;
        }
        await ctx.db.delete(session._id);
        deletedSessions += 1;
      }
    }

    let deletedCodes = 0;
    for (const account of accounts) {
      const codes = await ctx.db
        .query("authVerificationCodes")
        .withIndex("accountId", (q) => q.eq("accountId", account._id))
        .collect();
      for (const code of codes) {
        await ctx.db.delete(code._id);
        deletedCodes += 1;
      }
      await ctx.db.delete(account._id);
    }

    const rateLimits = (await ctx.db.query("authRateLimits").collect()).filter(
      (row) => row.identifier.toLowerCase().includes(email),
    );
    for (const row of rateLimits) {
      await ctx.db.delete(row._id);
    }

    let deletedServices = 0;
    let deletedDrivers = 0;
    for (const userId of userIds) {
      const asClient = await ctx.db
        .query("services")
        .withIndex("by_client", (q) => q.eq("clientId", userId))
        .collect();
      for (const service of asClient) {
        await deleteByService(ctx, service._id);
        deletedServices += 1;
      }

      const places = await ctx.db
        .query("savedPlaces")
        .withIndex("by_user", (q) => q.eq("userId", userId))
        .collect();
      for (const place of places) {
        await ctx.db.delete(place._id);
      }

      const notes = await ctx.db
        .query("notifications")
        .withIndex("by_user", (q) => q.eq("userId", userId))
        .collect();
      for (const note of notes) {
        await ctx.db.delete(note._id);
      }

      const threads = await ctx.db
        .query("supportThreads")
        .withIndex("by_user", (q) => q.eq("userId", userId))
        .collect();
      for (const thread of threads) {
        const threadMessages = await ctx.db
          .query("supportMessages")
          .withIndex("by_thread", (q) => q.eq("threadId", thread._id))
          .collect();
        for (const message of threadMessages) {
          await ctx.db.delete(message._id);
        }
        await ctx.db.delete(thread._id);
      }

      const scopes = await ctx.db
        .query("adminDistrictScopes")
        .withIndex("by_user", (q) => q.eq("userId", userId))
        .collect();
      for (const scope of scopes) {
        await ctx.db.delete(scope._id);
      }

      const applications = await ctx.db
        .query("driverApplications")
        .withIndex("by_user", (q) => q.eq("userId", userId))
        .collect();
      for (const application of applications) {
        await ctx.db.delete(application._id);
      }

      const drivers = await ctx.db
        .query("drivers")
        .withIndex("by_user", (q) => q.eq("userId", userId))
        .collect();
      for (const driver of drivers) {
        const offers = await ctx.db
          .query("serviceOffers")
          .withIndex("by_driver", (q) => q.eq("driverId", driver._id))
          .collect();
        for (const offer of offers) {
          await ctx.db.delete(offer._id);
        }
        const wallet = await ctx.db
          .query("driverWallets")
          .withIndex("by_driver", (q) => q.eq("driverId", driver._id))
          .unique();
        if (wallet !== null) {
          await ctx.db.delete(wallet._id);
        }
        const orders = await ctx.db
          .query("walletTopUpOrders")
          .withIndex("by_driver", (q) => q.eq("driverId", driver._id))
          .collect();
        for (const order of orders) {
          await ctx.db.delete(order._id);
        }
        const txs = await ctx.db
          .query("walletTransactions")
          .withIndex("by_driver", (q) => q.eq("driverId", driver._id))
          .collect();
        for (const tx of txs) {
          await ctx.db.delete(tx._id);
        }
        const payouts = await ctx.db
          .query("payouts")
          .withIndex("by_driver", (q) => q.eq("driverId", driver._id))
          .collect();
        for (const payout of payouts) {
          await ctx.db.delete(payout._id);
        }
        await ctx.db.delete(driver._id);
        deletedDrivers += 1;
      }

      const user = await ctx.db.get(userId);
      if (user !== null) {
        await ctx.db.delete(userId);
      }
    }

    return {
      email,
      userIds: [...userIds],
      deletedAccounts: accounts.length,
      deletedSessions,
      deletedRefreshTokens,
      deletedCodes,
      deletedRateLimits: rateLimits.length,
      deletedServices,
      deletedDrivers,
    };
  },
});
