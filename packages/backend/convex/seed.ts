import { createAccount, modifyAccountCredentials } from "@convex-dev/auth/server";
import { internal } from "./_generated/api";
import { internalMutation } from "./_generated/server";
import type { Doc, Id } from "./_generated/dataModel";
import type { MutationCtx } from "./_generated/server";
import { computePlatformCommission } from "./lib/constants";
import { ensureWallet } from "./driverWallets";

/**
 * Credenciales de la demo. Todas usan la misma contraseña para simplificar.
 * Cámbialas antes de cualquier entorno que no sea local.
 */
const DEMO_PASSWORD = "demo1234";
const OWNER_EMAIL = "ricardos@hercom.com";
const OWNER_PASSWORD = "Hercom2026";
const OWNER_NAME = "Ricardo Bejarano";

const DEMO_ADMIN = { email: "admin@demo.com", name: "Admin Demo" };
const DEMO_DRIVER = { email: "chofer@demo.com", name: "Carlos Chofer" };
const DEMO_CLIENT = { email: "cliente@demo.com", name: "Cliente Demo" };

/**
 * Crea las cuentas de demostración (admin, chofer y cliente) que SÍ pueden
 * iniciar sesión, además de un servicio de ejemplo ya asignado al chofer para
 * que se vea de inmediato en la app móvil.
 *
 * Idempotente: si las cuentas ya existen no las duplica, y solo crea el
 * servicio de ejemplo si el cliente aún no tiene servicios.
 *
 * Ejecutar con:
 *   npx convex run seed:seedDemo
 */
export const seedDemo = internalMutation({
  args: {},
  handler: async (ctx) => {
    await ctx.runMutation(internal.markets.ensureDefaults, {});

    const admin = await ensureUser(ctx, DEMO_ADMIN.email, DEMO_ADMIN.name, "superadmin");
    const driverUser = await ensureUser(ctx, DEMO_DRIVER.email, DEMO_DRIVER.name, "driver");
    const client = await ensureUser(ctx, DEMO_CLIENT.email, DEMO_CLIENT.name, "client");

    const driver = await ensureDriver(ctx, driverUser._id);
    await ensureDemoWalletBalance(ctx, driver._id);

    const existingServices = await ctx.db
      .query("services")
      .withIndex("by_client", (q) => q.eq("clientId", client._id))
      .collect();

    let serviceId: Id<"services"> | null = null;
    if (existingServices.length === 0) {
      const basePrice = 80;
      const offeredPrice = 80;
      const advanceAmount = 20;
      const totalPrice = offeredPrice;
      serviceId = await ctx.db.insert("services", {
        clientId: client._id,
        origin: {
          address: "Av. Reforma 100, CDMX",
          lat: 19.4326,
          lng: -99.1332,
        },
        destination: {
          address: "Aeropuerto Internacional CDMX (AICM)",
          lat: 19.4361,
          lng: -99.0719,
        },
        basePrice,
        offeredPrice,
        totalPrice,
        driverCommission: computePlatformCommission(offeredPrice),
        advanceAmount,
        serviceType: "app",
        requestChannel: "mobile_app",
        securityCode: "1234",
        status: "assigned",
        notes: "Servicio de demostración (seed)",
        requestedAt: Date.now(),
        assignedAt: Date.now(),
        driverId: driver._id,
      });
      // El chofer pasa a ocupado al tener un viaje asignado.
      await ctx.db.patch(driver._id, { status: "busy" });
    }

    return {
      message: "Seed completado.",
      credentials: {
        password: DEMO_PASSWORD,
        admin: DEMO_ADMIN.email,
        driver: DEMO_DRIVER.email,
        client: DEMO_CLIENT.email,
      },
      ids: {
        admin: admin._id,
        driverUser: driverUser._id,
        driver: driver._id,
        client: client._id,
        service: serviceId,
      },
    };
  },
});

export const DEMO_LIVE_SHARE_TOKEN = "demoviaje001";

/**
 * Viaje en curso con GPS para demo a gerencia (web comercial /live y admin).
 * Idempotente. Ejecutar: npx convex run seed:seedLiveDemo
 */
export const seedLiveDemo = internalMutation({
  args: {},
  handler: async (ctx) => {
    const driverUser = await ensureUser(
      ctx,
      DEMO_DRIVER.email,
      DEMO_DRIVER.name,
      "driver",
    );
    const client = await ensureUser(
      ctx,
      DEMO_CLIENT.email,
      DEMO_CLIENT.name,
      "client",
    );
    const driver = await ensureDriver(ctx, driverUser._id);
    await ensureDemoWalletBalance(ctx, driver._id);

    const origin = {
      address: "Av. Javier Prado Oeste 460, San Isidro",
      lat: -12.0931,
      lng: -77.0431,
      countryCode: "PE",
      department: "Lima",
      province: "Lima",
      district: "San Isidro",
    };
    const destination = {
      address: "Aeropuerto Internacional Jorge Chávez",
      lat: -12.0219,
      lng: -77.1143,
      countryCode: "PE",
      department: "Callao",
      province: "Callao",
      district: "Callao",
    };

    const existingTracking = await ctx.db
      .query("serviceTracking")
      .withIndex("by_share_token", (q) =>
        q.eq("shareToken", DEMO_LIVE_SHARE_TOKEN),
      )
      .unique();

    const now = Date.now();
    const trail = [
      { lat: -12.0931, lng: -77.0431, t: now - 180000 },
      { lat: -12.072, lng: -77.062, t: now - 120000 },
      { lat: -12.051, lng: -77.085, t: now - 60000 },
      { lat: -12.038, lng: -77.098, t: now },
    ];
    const last = trail[trail.length - 1]!;

    let serviceId: Id<"services">;
    if (existingTracking !== null) {
      serviceId = existingTracking.serviceId;
      await ctx.db.patch(serviceId, {
        status: "in_progress",
        origin,
        destination,
        driverId: driver._id,
        departedWithClientAt: now - 180000,
      });
      await ctx.db.patch(existingTracking._id, {
        lat: last.lat,
        lng: last.lng,
        updatedAt: now,
        trail,
      });
    } else {
      const offeredPrice = 80;
      serviceId = await ctx.db.insert("services", {
        clientId: client._id,
        driverId: driver._id,
        origin,
        destination,
        basePrice: offeredPrice,
        offeredPrice,
        totalPrice: offeredPrice,
        driverCommission: computePlatformCommission(offeredPrice),
        advanceAmount: 20,
        advanceConfirmedAt: now - 240000,
        serviceType: "app",
        requestChannel: "mobile_app",
        securityCode: "1234",
        status: "in_progress",
        notes: "Viaje demo en vivo (seedLiveDemo)",
        requestedAt: now - 360000,
        assignedAt: now - 300000,
        headingToPickupAt: now - 240000,
        arrivedPickupAt: now - 200000,
        departedWithClientAt: now - 180000,
      });
      await ctx.db.insert("serviceTracking", {
        serviceId,
        shareToken: DEMO_LIVE_SHARE_TOKEN,
        lat: last.lat,
        lng: last.lng,
        trail,
        updatedAt: now,
        createdAt: now - 240000,
      });
    }

    await ctx.db.patch(driver._id, { status: "busy" });

    return {
      message: "Viaje en vivo listo para demo.",
      shareToken: DEMO_LIVE_SHARE_TOKEN,
      liveUrl: `/live/${DEMO_LIVE_SHARE_TOKEN}`,
      serviceId,
    };
  },
});

/**
 * Busca un usuario por email; si no existe crea la cuenta (con contraseña real)
 * usando Convex Auth. Devuelve el documento de usuario.
 */
async function ensureUser(
  ctx: MutationCtx,
  email: string,
  name: string,
  role: Doc<"users">["role"],
): Promise<Doc<"users">> {
  const existing = await ctx.db
    .query("users")
    .withIndex("email", (q) => q.eq("email", email))
    .unique();
  if (existing !== null) {
    if (existing.role !== role) {
      await ctx.db.patch(existing._id, { role });
    }
    await ensurePasswordAccount(ctx, email, name, role);
    return (await ctx.db.get(existing._id)) as Doc<"users">;
  }

  await createAccount(ctx as never, {
    provider: "password",
    account: { id: email, secret: DEMO_PASSWORD },
    profile: { email, name, role },
  });

  const created = await ctx.db
    .query("users")
    .withIndex("email", (q) => q.eq("email", email))
    .unique();
  if (created === null) {
    throw new Error(`No se pudo crear la cuenta para ${email}.`);
  }
  return created;
}

async function ensurePasswordAccount(
  ctx: MutationCtx,
  email: string,
  name: string,
  role: Doc<"users">["role"],
): Promise<void> {
  const existingAccount = await ctx.db
    .query("authAccounts")
    .withIndex("providerAndAccountId", (q) =>
      q.eq("provider", "password").eq("providerAccountId", email),
    )
    .unique();

  if (existingAccount === null) {
    await createAccount(ctx as never, {
      provider: "password",
      account: { id: email, secret: DEMO_PASSWORD },
      profile: { email, name, role },
      shouldLinkViaEmail: true,
    });
    return;
  }

  await modifyAccountCredentials(ctx as never, {
    provider: "password",
    account: { id: email, secret: DEMO_PASSWORD },
  });
}

/**
 * Crea (o devuelve) el perfil de chofer asociado a un usuario.
 */
async function ensureDriver(
  ctx: MutationCtx,
  userId: Id<"users">,
): Promise<Doc<"drivers">> {
  const existing = await ctx.db
    .query("drivers")
    .withIndex("by_user", (q) => q.eq("userId", userId))
    .unique();
  if (existing !== null) {
    await ensureWallet(ctx, existing._id);
    return existing;
  }

  const driverId = await ctx.db.insert("drivers", {
    userId,
    status: "available",
    vehicle: {
      make: "Nissan",
      model: "Versa",
      plate: "DEMO-123",
      year: 2022,
      color: "Gris",
    },
    licenseNumber: "LIC-DEMO-0001",
    licenseExpiry: Date.now() + 365 * 24 * 60 * 60 * 1000,
    rating: 5,
    totalTrips: 0,
    countryCode: "PE",
    department: "Lima",
    province: "Lima",
    district: "Miraflores",
  });
  await ensureWallet(ctx, driverId);
  return (await ctx.db.get(driverId)) as Doc<"drivers">;
}

async function ensureDemoWalletBalance(
  ctx: MutationCtx,
  driverId: Id<"drivers">,
): Promise<void> {
  const wallet = await ensureWallet(ctx, driverId);
  if (wallet.balance !== undefined) {
    return;
  }
  await ctx.db.patch(wallet._id, {
    balance: 0,
    updatedAt: Date.now(),
  });
}

async function wipeTable(
  ctx: MutationCtx,
  table:
    | "serviceOffers"
    | "serviceTracking"
    | "serviceRatings"
    | "payments"
    | "walletTransactions"
    | "notifications"
    | "services"
    | "serviceMessages"
    | "payouts"
    | "driverWallets"
    | "driverApplications"
    | "adminDistrictScopes"
    | "drivers"
    | "promotions"
    | "supportMessages"
    | "supportThreads",
): Promise<number> {
  const rows = await ctx.db.query(table).collect();
  for (const row of rows) {
    await ctx.db.delete(row._id);
  }
  return rows.length;
}

function isAdminPanelUser(user: Doc<"users">): boolean {
  return user.role === "admin" || user.role === "superadmin";
}

function isStaffUser(user: Doc<"users">): boolean {
  return (
    user.role === "admin" ||
    user.role === "superadmin" ||
    user.role === "hr"
  );
}

async function deleteStorageIfPresent(
  ctx: MutationCtx,
  storageId: Id<"_storage"> | undefined,
): Promise<void> {
  if (storageId === undefined) {
    return;
  }
  await ctx.storage.delete(storageId);
}

async function wipeVehicleChecklists(ctx: MutationCtx): Promise<number> {
  const rows = await ctx.db.query("serviceVehicleChecklists").collect();
  for (const row of rows) {
    if (row.vehiclePhotos !== undefined) {
      for (const photo of row.vehiclePhotos) {
        await deleteStorageIfPresent(ctx, photo.storageId);
      }
    }
    await ctx.db.delete(row._id);
  }
  return rows.length;
}

async function wipeServiceRouteArchives(ctx: MutationCtx): Promise<number> {
  const rows = await ctx.db.query("serviceRouteArchives").collect();
  for (const row of rows) {
    await deleteStorageIfPresent(ctx, row.geoJsonStorageId);
    await ctx.db.delete(row._id);
  }
  return rows.length;
}

async function deleteAuthForUser(
  ctx: MutationCtx,
  userId: Id<"users">,
  email: string | undefined,
  phone: string | undefined,
): Promise<void> {
  const sessions = await ctx.db
    .query("authSessions")
    .withIndex("userId", (q) => q.eq("userId", userId))
    .collect();
  const sessionIds = new Set(sessions.map((session) => session._id));
  const verifiers = await ctx.db.query("authVerifiers").collect();
  for (const verifier of verifiers) {
    if (verifier.sessionId !== undefined && sessionIds.has(verifier.sessionId)) {
      await ctx.db.delete(verifier._id);
    }
  }
  for (const session of sessions) {
    const refreshTokens = await ctx.db
      .query("authRefreshTokens")
      .withIndex("sessionId", (q) => q.eq("sessionId", session._id))
      .collect();
    for (const token of refreshTokens) {
      await ctx.db.delete(token._id);
    }
    await ctx.db.delete(session._id);
  }

  const accounts = await ctx.db.query("authAccounts").collect();
  for (const account of accounts) {
    if (account.userId !== userId) {
      continue;
    }
    const codes = await ctx.db
      .query("authVerificationCodes")
      .withIndex("accountId", (q) => q.eq("accountId", account._id))
      .collect();
    for (const code of codes) {
      await ctx.db.delete(code._id);
    }
    await ctx.db.delete(account._id);
  }

  const identifiers = [email, phone].filter(
    (value): value is string => value !== undefined && value !== "",
  );
  for (const identifier of identifiers) {
    const rateLimit = await ctx.db
      .query("authRateLimits")
      .withIndex("identifier", (q) => q.eq("identifier", identifier))
      .unique();
    if (rateLimit !== null) {
      await ctx.db.delete(rateLimit._id);
    }
  }
}

/**
 * Borra viajes, ofertas, tracking, pagos y notificaciones de viaje.
 * Conserva usuarios, choferes y recargas de saldo (sin movimientos ligados a servicios).
 *
 *   npx convex run seed:clearTripsAndOffers
 *   npx convex run seed:clearTripsAndOffers --prod
 */
async function wipeAllTrips(ctx: MutationCtx) {
  const tripNotificationTypes = new Set<Doc<"notifications">["type"]>([
    "offer_received",
    "trip_confirmed_driver",
    "trip_confirmed_client",
    "driver_heading_pickup",
    "driver_arrived_pickup",
    "advance_confirmed",
    "trip_route_updated",
    "trip_extended",
  ]);

  const deleted = {
    serviceOffers: await wipeTable(ctx, "serviceOffers"),
    serviceTracking: await wipeTable(ctx, "serviceTracking"),
    serviceRouteArchives: await wipeServiceRouteArchives(ctx),
    serviceRatings: await wipeTable(ctx, "serviceRatings"),
    checklists: await wipeVehicleChecklists(ctx),
    payments: await wipeTable(ctx, "payments"),
    serviceMessages: await wipeTable(ctx, "serviceMessages"),
    services: await wipeTable(ctx, "services"),
    payouts: await wipeTable(ctx, "payouts"),
  };

  const notifications = await ctx.db.query("notifications").collect();
  let deletedNotifications = 0;
  for (const notification of notifications) {
    if (
      notification.serviceId !== undefined ||
      tripNotificationTypes.has(notification.type)
    ) {
      await ctx.db.delete(notification._id);
      deletedNotifications += 1;
    }
  }

  const walletTransactions = await ctx.db.query("walletTransactions").collect();
  let deletedWalletTransactions = 0;
  for (const transaction of walletTransactions) {
    if (transaction.serviceId !== undefined) {
      await ctx.db.delete(transaction._id);
      deletedWalletTransactions += 1;
    }
  }

  const users = await ctx.db.query("users").collect();
  let resetDiscountSlots = 0;
  for (const user of users) {
    if (user.firstTripsDiscountUsed === undefined || user.firstTripsDiscountUsed === 0) {
      continue;
    }
    await ctx.db.patch(user._id, { firstTripsDiscountUsed: 0 });
    resetDiscountSlots += 1;
  }

  const drivers = await ctx.db.query("drivers").collect();
  let resetDrivers = 0;
  for (const driver of drivers) {
    const needsReset = driver.status !== "available" || driver.totalTrips > 0;
    if (!needsReset) {
      continue;
    }
    await ctx.db.patch(driver._id, {
      status: "available",
      totalTrips: 0,
    });
    resetDrivers += 1;

    const wallet = await ensureWallet(ctx, driver._id);
    const remaining = await ctx.db
      .query("walletTransactions")
      .withIndex("by_driver", (q) => q.eq("driverId", driver._id))
      .collect();
    const balance = remaining.reduce((sum, tx) => {
      if (tx.type === "top_up") {
        return sum + (tx.pricePenPaid ?? 0);
      }
      if (tx.type === "commission_debit") {
        return sum - tx.amount;
      }
      return sum;
    }, 0);
    await ctx.db.patch(wallet._id, {
      balance: Math.round(balance * 100) / 100,
      updatedAt: Date.now(),
    });
  }

  return {
    deleted,
    deletedNotifications,
    deletedWalletTransactions,
    resetDrivers,
    resetDiscountSlots,
  };
}

export const clearTripsAndOffers = internalMutation({
  args: {},
  handler: async (ctx) => {
    const wiped = await wipeAllTrips(ctx);

    let toppedUpDrivers = 0;
    for (const driver of await ctx.db.query("drivers").collect()) {
      const before = (await ensureWallet(ctx, driver._id)).balance ?? 0;
      await ensureDemoWalletBalance(ctx, driver._id);
      const after = (await ensureWallet(ctx, driver._id)).balance ?? 0;
      if (after > before) {
        toppedUpDrivers += 1;
      }
    }

    return {
      message: "Viajes y ofertas eliminados.",
      ...wiped,
      toppedUpDrivers,
    };
  },
});

/**
 * Borra todos los viajes y lo que cuelga de ellos. No recarga saldo de choferes.
 *
 *   npx convex run seed:purgeAllTrips --prod
 */
export const purgeAllTrips = internalMutation({
  args: {},
  handler: async (ctx) => {
    const wiped = await wipeAllTrips(ctx);
    return { message: "Viajes eliminados.", ...wiped };
  },
});

/**
 * Deja el saldo de todos los choferes en 0 y borra el historial de movimientos.
 *
 *   npx convex run seed:clearAllDriverBalances --prod
 */
export const clearAllDriverBalances = internalMutation({
  args: {},
  handler: async (ctx) => {
    const deletedTransactions = await wipeTable(ctx, "walletTransactions");
    const wallets = await ctx.db.query("driverWallets").collect();
    const now = Date.now();
    for (const wallet of wallets) {
      await ctx.db.patch(wallet._id, {
        balance: 0,
        tripCredits: 0,
        updatedAt: now,
      });
    }
    return {
      message: "Saldo de choferes en cero.",
      wallets: wallets.length,
      deletedTransactions,
    };
  },
});

/**
 * Asegura la billetera de comisión de cada chofer (saldo 0 si no existía).
 *
 *   npx convex run seed:ensureAllDriverTripCredits --prod
 */
export const ensureAllDriverTripCredits = internalMutation({
  args: {},
  handler: async (ctx) => {
    let ensured = 0;
    for (const driver of await ctx.db.query("drivers").collect()) {
      await ensureDemoWalletBalance(ctx, driver._id);
      ensured += 1;
    }
    return {
      message: "Billeteras listas. La comisión se descuenta del saldo.",
      ensured,
    };
  },
});

/** Cuentas del panel que no se borran en limpiezas de producción. */
const HERCOM_STAFF_EMAILS = new Set([
  "ricardos@hercom.com",
  "lima@hercom.com",
  "rrhh@hercom.com",
]);

async function purgeDriversClientsAndTrips(
  ctx: MutationCtx,
  keepIds: Set<Id<"users">>,
): Promise<{
  kept: Array<{ email: string | null; name: string | null; role: string }>;
  removed: Array<{ email: string | null; name: string | null; role: string }>;
  deletedUsers: number;
  deletedScopes: number;
  deleted: Record<string, number>;
}> {
  const users = await ctx.db.query("users").collect();
  const kept = users
    .filter((user) => keepIds.has(user._id))
    .map((user) => ({
      email: user.email ?? null,
      name: user.name ?? null,
      role: user.role,
    }));

  const applications = await ctx.db.query("driverApplications").collect();
  for (const application of applications) {
    for (const photoId of application.licensePhotoIds) {
      await deleteStorageIfPresent(ctx, photoId);
    }
    await deleteStorageIfPresent(ctx, application.licensePdfId);
    await deleteStorageIfPresent(ctx, application.culPdfId);
    await deleteStorageIfPresent(ctx, application.conductorRecordPdfId);
  }

  const deleted = {
    serviceOffers: await wipeTable(ctx, "serviceOffers"),
    serviceTracking: await wipeTable(ctx, "serviceTracking"),
    serviceRouteArchives: await wipeServiceRouteArchives(ctx),
    serviceRatings: await wipeTable(ctx, "serviceRatings"),
    checklists: await wipeVehicleChecklists(ctx),
    payments: await wipeTable(ctx, "payments"),
    walletTransactions: await wipeTable(ctx, "walletTransactions"),
    notifications: await wipeTable(ctx, "notifications"),
    services: await wipeTable(ctx, "services"),
    payouts: await wipeTable(ctx, "payouts"),
    driverWallets: await wipeTable(ctx, "driverWallets"),
    driverApplications: await wipeTable(ctx, "driverApplications"),
    drivers: await wipeTable(ctx, "drivers"),
    supportMessages: await wipeTable(ctx, "supportMessages"),
    supportThreads: await wipeTable(ctx, "supportThreads"),
  };

  const scopes = await ctx.db.query("adminDistrictScopes").collect();
  let deletedScopes = 0;
  for (const scope of scopes) {
    if (keepIds.has(scope.userId)) {
      continue;
    }
    await ctx.db.delete(scope._id);
    deletedScopes += 1;
  }

  let deletedUsers = 0;
  const removed: Array<{ email: string | null; name: string | null; role: string }> =
    [];
  for (const user of users) {
    if (keepIds.has(user._id)) {
      continue;
    }
    await deleteStorageIfPresent(ctx, user.selfieStorageId);
    await deleteAuthForUser(ctx, user._id, user.email, user.phone);
    await ctx.db.delete(user._id);
    deletedUsers += 1;
    removed.push({
      email: user.email ?? null,
      name: user.name ?? null,
      role: user.role,
    });
  }

  return { kept, removed, deletedUsers, deletedScopes, deleted };
}

/**
 * Borra choferes, clientes y viajes. Solo conserva `ricardos@hercom.com` y
 * `lima@hercom.com` (y sus zonas admin).
 *
 *   npx convex run seed:clearDriversKeepHercomStaff
 *   npx convex run seed:clearDriversKeepHercomStaff --prod
 */
export const clearDriversKeepHercomStaff = internalMutation({
  args: {},
  handler: async (ctx) => {
    const users = await ctx.db.query("users").collect();
    const keepIds = new Set(
      users
        .filter((user) => {
          const email = user.email?.trim().toLowerCase() ?? "";
          return HERCOM_STAFF_EMAILS.has(email);
        })
        .map((user) => user._id),
    );
    const result = await purgeDriversClientsAndTrips(ctx, keepIds);
    return {
      message: "Choferes y clientes eliminados; solo staff Hercom.",
      staffEmails: [...HERCOM_STAFF_EMAILS],
      ...result,
    };
  },
});

/**
 * Reinicia choferes e inscripciones (perfiles, solicitudes, billeteras y viajes).
 * Conserva todo el staff del panel (incl. RR.HH. por zona) y las cuentas cliente.
 *
 *   npx convex run seed:clearDriverRegistrationsKeepStaff --prod
 */
export const clearDriverRegistrationsKeepStaff = internalMutation({
  args: {},
  handler: async (ctx) => {
    const users = await ctx.db.query("users").collect();
    const keepIds = new Set(
      users
        .filter((user) => isStaffUser(user) || user.role === "client")
        .map((user) => user._id),
    );
    const result = await purgeDriversClientsAndTrips(ctx, keepIds);
    return {
      message:
        "Choferes e inscripciones eliminados. Staff del panel y clientes conservados.",
      ...result,
    };
  },
});

/**
 * Borra clientes, choferes, viajes y solicitudes. Conserva usuarios del panel
 * interno (`admin` y `superadmin`) y sus zonas asignadas.
 *
 *   npx convex run seed:clearNonAdminsAndTrips
 *   npx convex run seed:clearNonAdminsAndTrips --prod
 */
export const clearNonAdminsAndTrips = internalMutation({
  args: {},
  handler: async (ctx) => {
    const users = await ctx.db.query("users").collect();
    const keepIds = new Set(
      users.filter(isAdminPanelUser).map((user) => user._id),
    );
    const result = await purgeDriversClientsAndTrips(ctx, keepIds);
    return {
      message: "Usuarios no admin y viajes eliminados.",
      ...result,
    };
  },
});

/**
 * Deja el entorno listo para mostrar al dueño: un solo superadmin,
 * sin admins, sin choferes, sin viajes ni solicitudes de registro.
 *
 *   npx convex run seed:resetForOwnerKickoff
 *   npx convex run seed:resetForOwnerKickoff --prod
 */
export const resetForOwnerKickoff = internalMutation({
  args: {},
  handler: async (ctx) => {
    await ctx.runMutation(internal.markets.ensureDefaults, {});

    const deleted = {
      serviceOffers: await wipeTable(ctx, "serviceOffers"),
      serviceTracking: await wipeTable(ctx, "serviceTracking"),
      serviceRouteArchives: await wipeServiceRouteArchives(ctx),
      serviceRatings: await wipeTable(ctx, "serviceRatings"),
      checklists: await wipeVehicleChecklists(ctx),
      payments: await wipeTable(ctx, "payments"),
      walletTransactions: await wipeTable(ctx, "walletTransactions"),
      notifications: await wipeTable(ctx, "notifications"),
      services: await wipeTable(ctx, "services"),
      payouts: await wipeTable(ctx, "payouts"),
      driverWallets: await wipeTable(ctx, "driverWallets"),
      driverApplications: await wipeTable(ctx, "driverApplications"),
      adminDistrictScopes: await wipeTable(ctx, "adminDistrictScopes"),
      drivers: await wipeTable(ctx, "drivers"),
      promotions: await wipeTable(ctx, "promotions"),
    };

    const users = await ctx.db.query("users").collect();
    let deletedUsers = 0;
    for (const user of users) {
      const email = user.email?.trim().toLowerCase() ?? "";
      if (email === OWNER_EMAIL) {
        await ctx.db.patch(user._id, {
          role: "superadmin",
          name: OWNER_NAME,
        });
        continue;
      }
      await deleteAuthForUser(ctx, user._id, user.email, user.phone);
      await ctx.db.delete(user._id);
      deletedUsers += 1;
    }

    const owner = await ensureUserWithPassword(
      ctx,
      OWNER_EMAIL,
      OWNER_NAME,
      "superadmin",
      OWNER_PASSWORD,
    );

    return {
      message: "Entorno limpio para pruebas con el dueño.",
      superadmin: {
        email: OWNER_EMAIL,
        password: OWNER_PASSWORD,
        userId: owner._id,
      },
      deletedUsers,
      deleted,
    };
  },
});

const LIMA_ADMIN_EMAIL = "lima@hercom.com";
const LIMA_ADMIN_PASSWORD = "LimaOps2026";
const LIMA_ADMIN_NAME = "Admin Lima";
const LIMA_PROVINCE_SCOPE = {
  countryCode: "PE",
  department: "Lima",
  province: "Lima",
  district: "",
} as const;

/**
 * Admin operativo de la provincia de Lima (depto Lima).
 * Ve todos los choferes y solicitudes inscritos en esa provincia, no el resto del país.
 *
 *   npx convex run seed:ensureLimaProvinceAdmin --prod
 */
export const ensureLimaProvinceAdmin = internalMutation({
  args: {},
  handler: async (ctx) => {
    const admin = await ensureUserWithPassword(
      ctx,
      LIMA_ADMIN_EMAIL,
      LIMA_ADMIN_NAME,
      "admin",
      LIMA_ADMIN_PASSWORD,
    );

    const existing = await ctx.db
      .query("adminDistrictScopes")
      .withIndex("by_user", (q) => q.eq("userId", admin._id))
      .collect();
    for (const row of existing) {
      await ctx.db.delete(row._id);
    }
    await ctx.db.insert("adminDistrictScopes", {
      userId: admin._id,
      ...LIMA_PROVINCE_SCOPE,
    });

    return {
      email: LIMA_ADMIN_EMAIL,
      password: LIMA_ADMIN_PASSWORD,
      name: LIMA_ADMIN_NAME,
      userId: admin._id,
      scope: "PE · Lima · Lima (toda la provincia)",
    };
  },
});

async function ensureUserWithPassword(
  ctx: MutationCtx,
  email: string,
  name: string,
  role: Doc<"users">["role"],
  password: string,
): Promise<Doc<"users">> {
  const existing = await ctx.db
    .query("users")
    .withIndex("email", (q) => q.eq("email", email))
    .unique();
  if (existing !== null) {
    if (existing.role !== role || existing.name !== name) {
      await ctx.db.patch(existing._id, { role, name });
    }
    const existingAccount = await ctx.db
      .query("authAccounts")
      .withIndex("providerAndAccountId", (q) =>
        q.eq("provider", "password").eq("providerAccountId", email),
      )
      .unique();
    if (existingAccount === null) {
      await createAccount(ctx as never, {
        provider: "password",
        account: { id: email, secret: password },
        profile: { email, name, role },
        shouldLinkViaEmail: true,
      });
    } else {
      await modifyAccountCredentials(ctx as never, {
        provider: "password",
        account: { id: email, secret: password },
      });
    }
    return (await ctx.db.get(existing._id)) as Doc<"users">;
  }

  await createAccount(ctx as never, {
    provider: "password",
    account: { id: email, secret: password },
    profile: { email, name, role },
  });
  const created = await ctx.db
    .query("users")
    .withIndex("email", (q) => q.eq("email", email))
    .unique();
  if (created === null) {
    throw new Error(`No se pudo crear la cuenta para ${email}.`);
  }
  return created;
}
