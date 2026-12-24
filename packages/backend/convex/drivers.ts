import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { driverStatusValidator } from "./schema";
import { getCurrentUser, requireDriver, requireFullAdmin, requireStaff, requireUser } from "./lib/auth";
import {
  canBrowseAllDriverRecords,
  driverMatchesDistrictScopes,
  getAccessContext,
} from "./lib/adminAccess";
import { ensureWallet } from "./driverWallets";
import { persistDriverLocation } from "./lib/driverLocation";
import {
  resolveDriverOfferRadiusKm,
  resolveMaxDriverOfferDistanceKm,
} from "./lib/driverOfferDiscovery";
import { snapOfferRadiusKm } from "./lib/offerRadiusOptions";
import { isValidGeoPoint } from "./lib/geoDistance";
import { normalizePersonNamePart } from "./lib/personName";
import { driverPhotoUrl } from "./lib/driverPublicPhoto";
import {
  canDriverTakeOrders,
  MISSING_PAYOUT_OFFER_MESSAGE,
} from "./lib/driverPayout";

/**
 * Lista los choferes disponibles. Usado por el panel admin para asignar.
 */
export const listAvailable = query({
  args: {},
  handler: async (ctx) => {
    await requireFullAdmin(ctx);
    return await ctx.db
      .query("drivers")
      .withIndex("by_status", (q) => q.eq("status", "available"))
      .collect();
  },
});

/**
 * Lista todos los choferes (panel admin).
 */
export const listAll = query({
  args: {},
  handler: async (ctx) => {
    const user = await requireStaff(ctx);
    const access = await getAccessContext(ctx, user);
    const drivers = await ctx.db.query("drivers").collect();
    if (canBrowseAllDriverRecords(user, access)) {
      return drivers;
    }
    return drivers.filter((driver) =>
      driverMatchesDistrictScopes(driver, access.districtScopes),
    );
  },
});

/**
 * Devuelve el perfil de chofer del usuario autenticado (o null).
 */
export const getMyDriverProfile = query({
  args: {},
  handler: async (ctx) => {
    const user = await getCurrentUser(ctx);
    if (user === null) {
      return null;
    }
    return await ctx.db
      .query("drivers")
      .withIndex("by_user", (q) => q.eq("userId", user._id))
      .unique();
  },
});

/**
 * Crea o actualiza el perfil de chofer del usuario autenticado.
 */
export const upsertDriverProfile = mutation({
  args: {
    vehicle: v.object({
      make: v.string(),
      model: v.string(),
      plate: v.string(),
      year: v.number(),
      color: v.optional(v.string()),
    }),
    licenseNumber: v.string(),
    licenseExpiry: v.number(),
  },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const existing = await ctx.db
      .query("drivers")
      .withIndex("by_user", (q) => q.eq("userId", user._id))
      .unique();

    if (existing !== null) {
      await ctx.db.patch(existing._id, {
        vehicle: args.vehicle,
        licenseNumber: args.licenseNumber,
        licenseExpiry: args.licenseExpiry,
      });
      return existing._id;
    }

    const driverId = await ctx.db.insert("drivers", {
      userId: user._id,
      status: "offline",
      vehicle: args.vehicle,
      licenseNumber: args.licenseNumber,
      licenseExpiry: args.licenseExpiry,
      rating: 5,
      totalTrips: 0,
    });
    await ensureWallet(ctx, driverId);
    return driverId;
  },
});

/**
 * Cambia el estado de disponibilidad del chofer autenticado.
 */
export const setStatus = mutation({
  args: {
    status: driverStatusValidator,
    lat: v.optional(v.number()),
    lng: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const { driver } = await requireDriver(ctx);
    if (args.status === "available") {
      if (!canDriverTakeOrders(driver)) {
        throw new ConvexError(MISSING_PAYOUT_OFFER_MESSAGE);
      }
      if (args.lat === undefined || args.lng === undefined) {
        throw new ConvexError(
          "Comparte tu ubicación para activarte y ver solicitudes cercanas.",
        );
      }
      await persistDriverLocation(ctx, driver._id, args.lat, args.lng);
    }
    await ctx.db.patch(driver._id, { status: args.status });
    return driver._id;
  },
});

/** Actualiza GPS del chofer (pestaña ofertas / antes de ofertar). */
export const updateMyLocation = mutation({
  args: {
    lat: v.number(),
    lng: v.number(),
  },
  handler: async (ctx, args) => {
    const { driver } = await requireDriver(ctx);
    if (!isValidGeoPoint(args.lat, args.lng)) {
      throw new ConvexError("Ubicación GPS no válida.");
    }
    await persistDriverLocation(ctx, driver._id, args.lat, args.lng);
    return { ok: true as const };
  },
});

/** Radio de búsqueda del chofer y el tope permitido por su mercado. */
export const getMyOfferRadius = query({
  args: {},
  handler: async (ctx) => {
    const { driver } = await requireDriver(ctx);
    const { radiusKm, marketMaxKm, optionsKm } = await resolveDriverOfferRadiusKm(
      ctx,
      driver,
    );
    return { radiusKm, marketMaxKm, optionsKm };
  },
});

export const setMyOfferRadius = mutation({
  args: { radiusKm: v.number() },
  handler: async (ctx, args) => {
    const { driver } = await requireDriver(ctx);
    if (!Number.isFinite(args.radiusKm)) {
      throw new ConvexError("Radio no válido.");
    }
    const marketMaxKm = await resolveMaxDriverOfferDistanceKm(
      ctx,
      driver.countryCode,
    );
    const radiusKm = snapOfferRadiusKm(args.radiusKm, marketMaxKm);
    await ctx.db.patch(driver._id, { offerRadiusKm: radiusKm });
    return { radiusKm, marketMaxKm };
  },
});

/**
 * Deshabilitado: el perfil de chofer solo se crea al aprobar una solicitud.
 */
export const ensureDemoDriverProfile = mutation({
  args: {},
  handler: async (ctx) => {
    await requireUser(ctx);
    throw new ConvexError(
      "Debes completar el registro de chofer y esperar la validación de Hercom.",
    );
  },
});

/**
 * Foto y texto que el cliente ve al recibir la oferta.
 */
export const getMyPublicCard = query({
  args: {},
  handler: async (ctx) => {
    const user = await getCurrentUser(ctx);
    if (user === null) {
      return null;
    }
    const driver = await ctx.db
      .query("drivers")
      .withIndex("by_user", (q) => q.eq("userId", user._id))
      .unique();
    if (driver === null) {
      return null;
    }
    const photoUrl =
      driver.publicPhotoStorageId !== undefined
        ? await ctx.storage.getUrl(driver.publicPhotoStorageId)
        : null;
    return {
      aboutMe: driver.aboutMe ?? "",
      photoUrl,
    };
  },
});

export const updateMyPublicCard = mutation({
  args: {
    aboutMe: v.string(),
    publicPhotoStorageId: v.optional(v.id("_storage")),
  },
  handler: async (ctx, args) => {
    const { driver } = await requireDriver(ctx);
    const aboutMe = args.aboutMe.trim();
    if (aboutMe.length > 280) {
      throw new ConvexError("El texto puede tener hasta 280 caracteres.");
    }
    await ctx.db.patch(driver._id, {
      aboutMe: aboutMe === "" ? undefined : aboutMe,
      ...(args.publicPhotoStorageId !== undefined
        ? { publicPhotoStorageId: args.publicPhotoStorageId }
        : {}),
    });
    return driver._id;
  },
});

/**
 * Actualiza datos de cobro del chofer (anticipo del cliente).
 */
export const updateMyPayoutProfile = mutation({
  args: {
    fullName: v.string(),
    dni: v.string(),
    yape: v.optional(v.string()),
    plin: v.optional(v.string()),
    bankAccount1: v.optional(v.string()),
    bankAccount2: v.optional(v.string()),
    bankAccount3: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const { driver } = await requireDriver(ctx);
    const fullName = normalizePersonNamePart(args.fullName);
    const dni = args.dni.trim();
    if (fullName.length < 3) {
      throw new ConvexError("Ingresa tus nombres completos.");
    }
    if (!/^\d{8}$/.test(dni)) {
      throw new ConvexError("El DNI debe tener 8 dígitos.");
    }
    const optional = (value: string | undefined) => {
      const trimmed = value?.trim() ?? "";
      return trimmed === "" ? undefined : trimmed;
    };
    const yape = optional(args.yape);
    const plin = optional(args.plin);
    if (yape === undefined && plin === undefined) {
      throw new ConvexError(
        "Ingresa Yape o Plin. Con uno de los dos el cliente puede adelantarte el anticipo.",
      );
    }
    await ctx.db.patch(driver._id, {
      fullName,
      dni,
      yape,
      plin,
      bankAccount1: optional(args.bankAccount1),
      bankAccount2: optional(args.bankAccount2),
      bankAccount3: optional(args.bankAccount3),
    });
    return driver._id;
  },
});

/**
 * Cliente: datos de cobro del chofer asignado a un servicio (para el anticipo).
 */
export const getPayoutForClientService = query({
  args: {
    serviceId: v.id("services"),
  },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const service = await ctx.db.get(args.serviceId);
    if (service === null || service.clientId !== user._id) {
      return null;
    }
    if (service.driverId === undefined) {
      return null;
    }
    const driver = await ctx.db.get(service.driverId);
    if (driver === null) {
      return null;
    }
    const driverUser = await ctx.db.get(driver.userId);
    return {
      fullName: driver.fullName?.trim() || driverUser?.name?.trim() || "Chofer",
      aboutMe: driver.aboutMe?.trim() || "",
      photoUrl: await driverPhotoUrl(ctx, driver, driverUser),
      dni: driver.dni?.trim() || "",
      yape: driver.yape?.trim() || "",
      plin: driver.plin?.trim() || "",
      bankAccount1: driver.bankAccount1?.trim() || "",
      bankAccount2: driver.bankAccount2?.trim() || "",
      bankAccount3: driver.bankAccount3?.trim() || "",
      phone: driverUser?.phone?.trim() || "",
    };
  },
});
