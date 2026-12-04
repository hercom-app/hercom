import { v } from "convex/values";
import { internalMutation, mutation, query } from "./_generated/server";
import type { Doc } from "./_generated/dataModel";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import {
  locationValidator,
  serviceRequestChannelValidator,
  serviceStatusValidator,
  serviceTypeValidator,
  tripPaymentMethodValidator,
} from "./schema";
import { matchesOriginRegion, resolveCountryCode } from "./lib/regionFilters";
import { normalizeCountryCode } from "./data/countryCatalog";
import {
  computeClientAdvance,
  PENDING_SERVICE_TTL_MS,
} from "./lib/constants";
import { getMarketByCountry } from "./lib/markets";
import type { MarketPricing } from "./lib/markets";
import { applyPromotionToListPrice } from "./lib/promotions";
import { driverFacingTripMoney } from "./lib/driverFare";
import { quoteDriverFare } from "./lib/driverFare";
import {
  consumeFirstTripsSlot,
  DEFAULT_FIRST_TRIPS_DISCOUNT_LIMIT,
  DEFAULT_FIRST_TRIPS_DISCOUNT_RATE,
  hasFirstTripsDiscountRoom,
  loadFirstTripsDiscountForWrite,
  occupiesFirstTripsSlot,
  releaseFirstTripsSlot,
  type FirstTripsDiscountState,
} from "./lib/firstTrips";
import {
  computeClientTotalForOffer,
  computePlatformCommissionForService,
  resolveServiceHoursAndHourlyRate,
} from "./lib/pricing";
import { computeServiceEndsAt } from "./lib/commissionTiers";
import { quoteServiceListPrice } from "./lib/nightRate";
import { requireDriver, requireFullAdmin, requireStaff, requireUser } from "./lib/auth";
import { hasYapeOrPlin } from "./lib/driverPayout";
import { resolveCommissionRate, resolveOfferLimits } from "./lib/offerLimits";
import {
  canBrowseAllDriverRecords,
  driverMatchesDistrictScopes,
  filterServicesByAccess,
  getAccessContext,
  isStaffRole,
  originMatchesDistrictScopes,
} from "./lib/adminAccess";
import {
  balanceCoversCommission,
  debitCommissionForService,
  getWalletBalance,
  insufficientBalanceMessage,
} from "./driverWallets";
import { createNotification } from "./notifications";
import { getCurrentStop, getServiceStops } from "./lib/serviceStops";
import { driverPhotoUrl } from "./lib/driverPublicPhoto";
import { ensureServiceTracking } from "./serviceTracking";
import { finalizeServiceRouteArchive } from "./lib/serviceRouteArchive";
import {
  isTerminalServiceStatus,
  isUnattendedService,
} from "./lib/serviceClosure";
import { resolveDriverLocationForOffers } from "./lib/driverLocation";
import { resolveDriverOfferRadiusKm } from "./lib/driverOfferDiscovery";
import {
  formatPersonNameForDisplay,
  formatPeruPersonFullName,
} from "./lib/personName";
import { estimateRoadLeg, isWithinDriverServiceRadius } from "./lib/geoDistance";
import {
  deleteVehicleChecklistPhotos,
  hasRequiredVehiclePhotos,
  MISSING_VEHICLE_PHOTOS_MESSAGE,
} from "./lib/vehicleChecklistPhotos";
import type { ServiceClosureReason } from "./lib/serviceClosure";

function passengerFields(
  user: Doc<"users">,
  args: {
    forSelf?: boolean;
    passengerName?: string;
    passengerPhone?: string;
  },
): {
  forSelf: boolean;
  passengerName: string;
  passengerPhone?: string;
} {
  const forSelf = args.forSelf !== false;
  if (forSelf) {
    const fromParts = [user.firstName, user.firstLastName, user.secondLastName]
      .map((part) => part?.trim())
      .filter((part): part is string => part !== undefined && part !== "");
    const passengerName = (
      fromParts.join(" ") ||
      user.name?.trim() ||
      "Cliente"
    ).trim();
    const phone = user.phone?.trim();
    return {
      forSelf: true,
      passengerName,
      ...(phone !== undefined && phone !== "" ? { passengerPhone: phone } : {}),
    };
  }
  const passengerName = args.passengerName?.trim() ?? "";
  const passengerPhone = args.passengerPhone?.trim() ?? "";
  if (passengerName.length < 2) {
    throw new Error("Indica el nombre de quien va a usar el servicio.");
  }
  const digits = passengerPhone.replace(/\D/g, "");
  if (digits.length < 6) {
    throw new Error("Indica el teléfono de quien va a usar el servicio.");
  }
  return { forSelf: false, passengerName, passengerPhone };
}

/**
 * Crea una solicitud de servicio (cliente autenticado).
 * Calcula la comisión del chofer a partir del precio total.
 */
export const createService = mutation({
  args: {
    origin: locationValidator,
    destination: locationValidator,
    extraDestinations: v.optional(v.array(locationValidator)),
    basePrice: v.number(),
    /**
     * Horas contratadas. Con este dato el servidor fija la tarifa por hora según
     * la hora de inicio (día o nocturna). Sin él (app antigua) se infiere del monto.
     */
    serviceHours: v.optional(v.number()),
    notes: v.optional(v.string()),
    requestChannel: v.optional(serviceRequestChannelValidator),
    forSelf: v.optional(v.boolean()),
    passengerName: v.optional(v.string()),
    passengerPhone: v.optional(v.string()),
    scheduledPickupAt: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const origin = normalizeServiceLocation(args.origin);
    const destination = normalizeServiceLocation(args.destination);
    const market = await getMarketByCountry(ctx, origin.countryCode);

    if (args.scheduledPickupAt !== undefined) {
      const minPickupAt = Date.now() + 60 * 60 * 1000 - 60_000;
      if (args.scheduledPickupAt < minPickupAt) {
        throw new Error(
          "La hora del servicio debe ser al menos 1 hora después de ahora.",
        );
      }
    }

    let listPrice = args.basePrice;
    let fixedRate: { serviceHours: number; hourlyRate: number } | undefined;
    let nightRateApplied: boolean | undefined;
    if (args.serviceHours !== undefined) {
      if (
        !Number.isInteger(args.serviceHours) ||
        args.serviceHours < market.minServiceHours ||
        args.serviceHours > 24
      ) {
        throw new Error(
          `Las horas del servicio deben ser un entero entre ${market.minServiceHours} y 24.`,
        );
      }
      // La tarifa depende de la hora de inicio; sin hora programada rige "ahora".
      const quote = quoteServiceListPrice(
        market,
        args.scheduledPickupAt ?? Date.now(),
        args.serviceHours,
      );
      if (args.basePrice + 0.01 < quote.listPrice) {
        throw new Error(
          `La tarifa ${quote.isNight ? "nocturna" : "de día"} es ${market.currencySymbol}${quote.hourlyRate}/hora. Actualiza la app y vuelve a solicitar.`,
        );
      }
      listPrice = quote.listPrice;
      nightRateApplied = quote.isNight;
      fixedRate = {
        serviceHours: args.serviceHours,
        hourlyRate: quote.hourlyRate,
      };
    } else if (args.basePrice < market.minServicePrice) {
      throw new Error(
        `La tarifa base mínima es ${market.currencySymbol}${market.minServicePrice} (${market.currencySymbol}${market.hourlyRate}/hora × ${market.minServiceHours}h mínimas).`,
      );
    }
    const extraDestinations = normalizeExtraDestinations(args.extraDestinations);
    const basePrice = normalizeMoney(listPrice);
    const { serviceType, requestChannel } = resolveServiceClassification(
      user.role,
      args.requestChannel,
    );
    const slot = await loadFirstTripsDiscountForWrite(ctx, user._id);
    const pricing = await buildServicePricingFields(
      ctx,
      basePrice,
      origin,
      slot,
      fixedRate,
    );

    const serviceId = await ctx.db.insert("services", {
      clientId: user._id,
      origin,
      destination,
      ...(extraDestinations !== undefined ? { extraDestinations } : {}),
      ...pricing,
      ...(nightRateApplied !== undefined ? { nightRateApplied } : {}),
      serviceType,
      requestChannel,
      status: "pending",
      ...(args.notes !== undefined ? { notes: args.notes } : {}),
      ...passengerFields(user, args),
      ...(args.scheduledPickupAt !== undefined
        ? { scheduledPickupAt: args.scheduledPickupAt }
        : {}),
      requestedAt: Date.now(),
    });
    await consumeFirstTripsSlot(ctx, user._id, slot);
    return serviceId;
  },
});

/**
 * Admin registra solicitud premium (teléfono o web comercial en nombre del cliente).
 */
export const createPremiumServiceAsAdmin = mutation({
  args: {
    clientId: v.id("users"),
    origin: locationValidator,
    destination: locationValidator,
    extraDestinations: v.optional(v.array(locationValidator)),
    basePrice: v.number(),
    requestChannel: v.union(
      v.literal("phone"),
      v.literal("web_comercial"),
    ),
    notes: v.optional(v.string()),
    forSelf: v.optional(v.boolean()),
    passengerName: v.optional(v.string()),
    passengerPhone: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    await requireFullAdmin(ctx);
    const client = await ctx.db.get(args.clientId);
    if (client === null) {
      throw new Error("Cliente no encontrado.");
    }
    const origin = normalizeServiceLocation(args.origin);
    const destination = normalizeServiceLocation(args.destination);
    const market = await getMarketByCountry(ctx, origin.countryCode);
    if (args.basePrice < market.minServicePrice) {
      throw new Error(
        `La tarifa base mínima es ${market.currencySymbol}${market.minServicePrice} (${market.currencySymbol}${market.hourlyRate}/hora × ${market.minServiceHours}h mínimas).`,
      );
    }
    const extraDestinations = normalizeExtraDestinations(args.extraDestinations);
    const basePrice = normalizeMoney(args.basePrice);
    const slot = await loadFirstTripsDiscountForWrite(ctx, args.clientId);
    const pricing = await buildServicePricingFields(ctx, basePrice, origin, slot);

    const serviceId = await ctx.db.insert("services", {
      clientId: args.clientId,
      origin,
      destination,
      ...(extraDestinations !== undefined ? { extraDestinations } : {}),
      ...pricing,
      serviceType: "premium",
      requestChannel: args.requestChannel,
      status: "pending",
      ...(args.notes !== undefined ? { notes: args.notes } : {}),
      ...passengerFields(client, args),
      requestedAt: Date.now(),
    });
    await consumeFirstTripsSlot(ctx, args.clientId, slot);
    return serviceId;
  },
});

/**
 * Asigna un chofer a un servicio pendiente (panel admin).
 * Marca al chofer como ocupado.
 */
export const assignDriver = mutation({
  args: {
    serviceId: v.id("services"),
    driverId: v.id("drivers"),
  },
  handler: async (ctx, args) => {
    await requireFullAdmin(ctx);

    const service = await ctx.db.get(args.serviceId);
    if (service === null) {
      throw new Error("Servicio no encontrado.");
    }
    if (service.status !== "pending") {
      throw new Error("Solo se pueden asignar servicios pendientes.");
    }

    const driver = await ctx.db.get(args.driverId);
    if (driver === null) {
      throw new Error("Chofer no encontrado.");
    }
    if (driver.status !== "available") {
      throw new Error("El chofer no está disponible.");
    }
    if (!hasYapeOrPlin(driver)) {
      throw new Error(
        "El chofer no tiene Yape ni Plin. No se le asigna un viaje hasta que cargue un medio para el anticipo.",
      );
    }
    const securityCode = generateSecurityCode();
    const offeredPrice = service.catalogBasePrice ?? service.basePrice;
    const market = await getMarketByCountry(ctx, service.origin.countryCode);
    const commissionRate = await resolveCommissionRate(ctx, service.origin);
    const { serviceHours, hourlyRateSnapshot } = resolveServiceHoursAndHourlyRate(
      offeredPrice,
      market,
      service.serviceHours,
      service.hourlyRateSnapshot,
    );
    const clientTotal = computeClientTotalForOffer(
      offeredPrice,
      service.discountRate,
      commissionRate,
    );
    const commission = computePlatformCommissionForService(
      offeredPrice,
      service.discountRate,
      { commissionRate },
    );
    const balance = await getWalletBalance(ctx, driver._id);
    if (!balanceCoversCommission(balance, commission)) {
      throw new Error(
        insufficientBalanceMessage(balance, commission, commissionRate),
      );
    }
    const advanceAmount = computeClientAdvance(clientTotal);
    await ctx.db.patch(service._id, {
      driverId: driver._id,
      offeredPrice,
      totalPrice: clientTotal,
      driverCommission: commission,
      advanceAmount,
      serviceHours,
      hourlyRateSnapshot,
      securityCode,
      status: "assigned",
      assignedAt: Date.now(),
    });
    await ctx.db.patch(driver._id, { status: "busy" });
    await createNotification(ctx, {
      userId: driver.userId,
      type: "trip_confirmed_driver",
      title: "Viaje confirmado",
      message: `Se te asignó un viaje. Anticipo a recibir: S/${advanceAmount.toFixed(2)} (25%). Código de inicio: ${securityCode}.`,
      serviceId: service._id,
    });
    await createNotification(ctx, {
      userId: service.clientId,
      type: "trip_confirmed_client",
      title: "Chofer confirmado",
      message: `Tu viaje ya tiene chofer asignado. Entrega S/${advanceAmount.toFixed(2)} de anticipo (25%) antes de que salga. Código de inicio: ${securityCode}.`,
      serviceId: service._id,
    });

    return service._id;
  },
});

/**
 * Servicios abiertos para que choferes disponibles puedan ofertar tarifa.
 * Solo muestra pending dentro del TTL (ver PENDING_SERVICE_TTL_MS).
 */
export const listOpenForOffers = query({
  args: {
    driverLat: v.optional(v.number()),
    driverLng: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const { driver } = await requireDriver(ctx);
    const { radiusKm: maxDistanceKm, marketMaxKm } =
      await resolveDriverOfferRadiusKm(ctx, driver);
    const cutoff = Date.now() - PENDING_SERVICE_TTL_MS;
    const driverLocation = resolveDriverLocationForOffers(
      driver,
      args.driverLat,
      args.driverLng,
    );
    // Incluye solicitudes propias: útil para QA con un solo equipo/cuenta.
    const pending = await ctx.db
      .query("services")
      .withIndex("by_status", (q) => q.eq("status", "pending"))
      .order("desc")
      .collect();
    const fresh = pending.filter((service) => service.requestedAt >= cutoff);
    if (driverLocation === null) {
      return { maxDistanceKm, marketMaxKm, services: [] };
    }
    const nearby = fresh.filter((service) =>
      isWithinDriverServiceRadius(
        driverLocation,
        service.origin,
        maxDistanceKm,
      ),
    );
    const marketByCountry = new Map<string, MarketPricing>();
    const services = [];
    for (const service of nearby) {
      const countryKey = service.origin.countryCode ?? "";
      let market = marketByCountry.get(countryKey);
      if (market === undefined) {
        market = await getMarketByCountry(ctx, service.origin.countryCode);
        marketByCountry.set(countryKey, market);
      }
      services.push({
        ...service,
        offerCard: await buildOfferCard(ctx, service, driverLocation, market),
      });
    }
    return { maxDistanceKm, marketMaxKm, services };
  },
});

function firstNameForDisplay(user: Doc<"users"> | null): string {
  const raw = user?.firstName?.trim() || user?.name?.trim() || "";
  const first = raw.split(/\s+/)[0] ?? "";
  if (first === "") {
    return "Cliente";
  }
  return first.charAt(0).toUpperCase() + first.slice(1).toLowerCase();
}

/** Datos de tarjeta en Lista: cliente (sin apellidos), tiempo contratado y tramos estimados. */
async function buildOfferCard(
  ctx: QueryCtx,
  service: Doc<"services">,
  driverLocation: { lat: number; lng: number },
  market: MarketPricing,
) {
  const listPrice = normalizeMoney(service.catalogBasePrice ?? service.basePrice);
  const { serviceHours } = resolveServiceHoursAndHourlyRate(
    listPrice,
    market,
    service.serviceHours,
    service.hourlyRateSnapshot,
  );
  const client = await ctx.db.get(service.clientId);
  const clientServices = await ctx.db
    .query("services")
    .withIndex("by_client", (q) => q.eq("clientId", service.clientId))
    .collect();
  const clientPhotoUrl =
    client?.image ??
    (client?.selfieStorageId !== undefined
      ? await ctx.storage.getUrl(client.selfieStorageId)
      : null);
  const stops = getServiceStops(service);
  const finalStop = stops[stops.length - 1] ?? service.destination;
  const discountRate = service.discountRate ?? 0;
  const commissionRate = await resolveCommissionRate(ctx, service.origin);
  return {
    listPrice,
    serviceHours,
    /** Hora de inicio que eligió el cliente (null en pedidos antiguos). */
    scheduledPickupAt: service.scheduledPickupAt ?? null,
    /** Tarifa por hora con la que se cotizó este servicio. */
    hourlyRate: service.hourlyRateSnapshot ?? null,
    /** true si rige la tarifa nocturna. */
    nightRate: service.nightRateApplied === true,
    discountRate,
    commissionRate,
    discountKind: service.discountKind,
    discountLabel:
      service.discountKind === "campaign"
        ? (service.promotionName ?? "Campaña")
        : discountRate > 0
          ? "Primeros viajes"
          : "",
    firstTrips: service.discountKind !== "campaign" && discountRate > 0,
    clientFirstName: firstNameForDisplay(client),
    clientPhotoUrl,
    clientTrips: clientServices.filter((item) => item.status === "finished").length,
    pickup: estimateRoadLeg([driverLocation, service.origin]),
    trip: estimateRoadLeg([service.origin, ...stops]),
    destinationAddress: finalStop.address,
  };
}

/**
 * Cancela solicitudes pending más viejas que el TTL.
 * Invocado por cron cada 15 min.
 */
export const expireStalePending = internalMutation({
  args: {},
  handler: async (ctx) => {
    const cutoff = Date.now() - PENDING_SERVICE_TTL_MS;
    const pending = await ctx.db
      .query("services")
      .withIndex("by_status", (q) => q.eq("status", "pending"))
      .collect();
    let expired = 0;
    const now = Date.now();
    for (const service of pending) {
      if (service.requestedAt < cutoff) {
        await ctx.db.patch(service._id, unattendedServicePatch(now));
        if (occupiesFirstTripsSlot(service.status)) {
          await releaseFirstTripsSlot(ctx, service.clientId);
        }
        expired += 1;
      }
    }
    return { expired };
  },
});

async function purgeAllServicesAndReleaseDrivers(ctx: MutationCtx): Promise<{
  deletedOffers: number;
  deletedServices: number;
  releasedDrivers: number;
}> {
  const offers = await ctx.db.query("serviceOffers").collect();
  for (const offer of offers) {
    await ctx.db.delete(offer._id);
  }
  const services = await ctx.db.query("services").collect();
  for (const service of services) {
    await ctx.db.delete(service._id);
  }

  const drivers = await ctx.db.query("drivers").collect();
  let releasedDrivers = 0;
  for (const driver of drivers) {
    if (driver.status !== "available") {
      await ctx.db.patch(driver._id, { status: "available" });
      releasedDrivers += 1;
    }
  }

  return {
    deletedOffers: offers.length,
    deletedServices: services.length,
    releasedDrivers,
  };
}

/**
 * DEMO: borra todos los servicios y ofertas, y libera choferes.
 * Uso: `npx convex run services:purgeAllForDemo`
 */
export const purgeAllForDemo = internalMutation({
  args: {},
  handler: async (ctx) => purgeAllServicesAndReleaseDrivers(ctx),
});

/** Superadmin: borra todos los servicios y deja choferes disponibles. */
export const purgeAllServicesForAdmin = mutation({
  args: {},
  handler: async (ctx) => {
    await requireFullAdmin(ctx);
    return await purgeAllServicesAndReleaseDrivers(ctx);
  },
});

/**
 * Borra los servicios en curso (y sus filas relacionadas) y libera choferes "busy".
 * El historial cerrado y los movimientos de saldo no se tocan.
 * Uso: `npx convex run services:purgeActiveServices --prod`
 */
export const purgeActiveServices = internalMutation({
  args: {},
  handler: async (ctx) => {
    const services = await ctx.db.query("services").collect();
    const active = services.filter(
      (service) => !isTerminalServiceStatus(service.status),
    );
    const deleteIds = new Set(active.map((service) => service._id));

    const relatedTables = [
      "serviceOffers",
      "serviceTracking",
      "payments",
      "serviceRatings",
    ] as const;
    let deletedRelated = 0;
    for (const table of relatedTables) {
      const rows = await ctx.db.query(table).collect();
      for (const row of rows) {
        if (deleteIds.has(row.serviceId)) {
          await ctx.db.delete(row._id);
          deletedRelated += 1;
        }
      }
    }
    const checklists = await ctx.db.query("serviceVehicleChecklists").collect();
    for (const checklist of checklists) {
      if (deleteIds.has(checklist.serviceId)) {
        await deleteVehicleChecklistPhotos(ctx, checklist.vehiclePhotos);
        await ctx.db.delete(checklist._id);
        deletedRelated += 1;
      }
    }

    const notifications = await ctx.db.query("notifications").collect();
    for (const notification of notifications) {
      if (
        notification.serviceId !== undefined &&
        deleteIds.has(notification.serviceId)
      ) {
        await ctx.db.delete(notification._id);
        deletedRelated += 1;
      }
    }

    for (const service of active) {
      await ctx.db.delete(service._id);
    }

    const drivers = await ctx.db.query("drivers").collect();
    const releasedDrivers: string[] = [];
    for (const driver of drivers) {
      if (driver.status === "busy") {
        await ctx.db.patch(driver._id, { status: "available" });
        releasedDrivers.push(driver.fullName ?? driver._id);
      }
    }

    return {
      deletedServices: active.map((service) => ({
        serviceId: service._id,
        status: service.status,
      })),
      deletedRelated,
      releasedDrivers,
    };
  },
});

/**
 * DEMO: deja solo el servicio más reciente (el que acabas de pedir) y borra el resto.
 * Uso: `npx convex run services:keepLatestForDemo`
 */
export const keepLatestForDemo = internalMutation({
  args: {},
  handler: async (ctx) => {
    const services = await ctx.db.query("services").collect();
    if (services.length === 0) {
      return { kept: null, deletedServices: 0 };
    }
    services.sort((a, b) => b.requestedAt - a.requestedAt);
    const keep = services[0]!;
    const toDelete = services.slice(1);
    const deleteIds = new Set(toDelete.map((service) => service._id));

    const relatedTables = [
      "serviceOffers",
      "serviceTracking",
      "payments",
      "serviceRatings",
    ] as const;
    for (const table of relatedTables) {
      const rows = await ctx.db.query(table).collect();
      for (const row of rows) {
        if (deleteIds.has(row.serviceId)) {
          await ctx.db.delete(row._id);
        }
      }
    }
    const checklists = await ctx.db.query("serviceVehicleChecklists").collect();
    for (const checklist of checklists) {
      if (deleteIds.has(checklist.serviceId)) {
        await deleteVehicleChecklistPhotos(ctx, checklist.vehiclePhotos);
        await ctx.db.delete(checklist._id);
      }
    }

    const notifications = await ctx.db.query("notifications").collect();
    for (const notification of notifications) {
      if (
        notification.serviceId !== undefined &&
        deleteIds.has(notification.serviceId)
      ) {
        await ctx.db.delete(notification._id);
      }
    }

    const walletTx = await ctx.db.query("walletTransactions").collect();
    for (const tx of walletTx) {
      if (tx.serviceId !== undefined && deleteIds.has(tx.serviceId)) {
        await ctx.db.delete(tx._id);
      }
    }

    for (const service of toDelete) {
      await ctx.db.delete(service._id);
    }

    const keepDriverId = keep.driverId;
    const drivers = await ctx.db.query("drivers").collect();
    let releasedDrivers = 0;
    for (const driver of drivers) {
      if (driver.status !== "busy") {
        continue;
      }
      if (keepDriverId !== undefined && driver._id === keepDriverId) {
        continue;
      }
      await ctx.db.patch(driver._id, { status: "available" });
      releasedDrivers += 1;
    }

    return {
      kept: {
        serviceId: keep._id,
        status: keep.status,
        origin: keep.origin.address,
        destination: keep.destination.address,
        requestedAt: keep.requestedAt,
      },
      deletedServices: toDelete.length,
      releasedDrivers,
    };
  },
});

/**
 * Transiciones de estado permitidas por parte del chofer.
 * Nota: `en_route` se conserva por compatibilidad con datos legacy.
 */
const DRIVER_TRANSITIONS: Record<Doc<"services">["status"], Doc<"services">["status"][]> = {
  pending: [],
  assigned: ["heading_to_pickup", "cancelled"],
  heading_to_pickup: ["arrived_pickup", "cancelled"],
  arrived_pickup: ["in_progress", "cancelled"],
  in_progress: ["arrived_destination", "cancelled"],
  arrived_destination: ["finished"],
  en_route: ["arrived_destination", "finished", "cancelled"],
  finished: [],
  unattended: [],
  cancelled: [],
};

/**
 * Cliente confirma que ya envió el adelanto del 25% al chofer.
 */
export const confirmAdvanceSent = mutation({
  args: {
    serviceId: v.id("services"),
    paymentMethod: tripPaymentMethodValidator,
  },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const service = await ctx.db.get(args.serviceId);
    if (service === null) {
      throw new Error("Servicio no encontrado.");
    }
    if (service.clientId !== user._id) {
      throw new Error("No autorizado para este servicio.");
    }
    if (service.status !== "assigned") {
      throw new Error("Solo puedes confirmar adelanto en servicios asignados.");
    }
    if (service.offeredPrice === undefined) {
      throw new Error("Este servicio no tiene tarifa ofertada definida.");
    }
    if (service.advanceSentAt !== undefined) {
      return service._id;
    }
    const advanceAmount =
      service.advanceAmount ?? computeClientAdvance(service.totalPrice);
    const now = Date.now();
    await ctx.db.patch(service._id, {
      advanceAmount,
      advancePaymentMethod: args.paymentMethod,
      advanceSentAt: now,
    });
    if (service.driverId !== undefined) {
      const driver = await ctx.db.get(service.driverId);
      if (driver !== null) {
        await createNotification(ctx, {
          userId: driver.userId,
          type: "advance_sent",
          title: "Cliente confirmó el adelanto",
          message: `El cliente registró el adelanto de S/${advanceAmount.toFixed(2)}. Confirma que lo recibiste en la app.`,
          serviceId: service._id,
        });
      }
    }
    return service._id;
  },
});

/**
 * Cliente corrige el medio del adelanto antes de que el chofer lo confirme.
 */
export const updateAdvanceSent = mutation({
  args: {
    serviceId: v.id("services"),
    paymentMethod: tripPaymentMethodValidator,
  },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const service = await ctx.db.get(args.serviceId);
    if (service === null || service.clientId !== user._id) {
      throw new Error("No autorizado para este servicio.");
    }
    if (service.status !== "assigned" || service.advanceSentAt === undefined) {
      throw new Error("Aún no hay adelanto registrado para corregir.");
    }
    if (service.advanceConfirmedAt !== undefined) {
      throw new Error("El chofer ya confirmó el adelanto; no se puede cambiar.");
    }
    await ctx.db.patch(service._id, {
      advancePaymentMethod: args.paymentMethod,
      advanceSentAt: Date.now(),
    });
    return service._id;
  },
});

/**
 * Chofer confirma que el cliente le entregó el anticipo del 25% antes de salir.
 */
export const confirmAdvanceReceived = mutation({
  args: {
    serviceId: v.id("services"),
  },
  handler: async (ctx, args) => {
    const { driver } = await requireDriver(ctx);
    const service = await ctx.db.get(args.serviceId);
    if (service === null) {
      throw new Error("Servicio no encontrado.");
    }
    if (service.driverId !== driver._id) {
      throw new Error("Este servicio no está asignado a ti.");
    }
    if (service.status !== "assigned") {
      throw new Error("Solo puedes confirmar anticipo en servicios asignados.");
    }
    if (service.advanceConfirmedAt !== undefined) {
      return service._id;
    }
    if (service.advanceSentAt === undefined) {
      throw new Error(
        "El cliente aún no confirmó en la app que envió el adelanto. Pídele que lo marque tras transferir.",
      );
    }
    if (service.offeredPrice === undefined) {
      throw new Error("Este servicio no tiene tarifa ofertada definida.");
    }

    const advanceAmount =
      service.advanceAmount ?? computeClientAdvance(service.totalPrice);
    const now = Date.now();
    await ctx.db.patch(service._id, {
      advanceAmount,
      advanceConfirmedAt: now,
    });
    await createNotification(ctx, {
      userId: service.clientId,
      type: "advance_confirmed",
      title: "Anticipo confirmado",
      message: `El chofer confirmó que recibió el anticipo de S/${advanceAmount.toFixed(2)} (25%).`,
      serviceId: service._id,
    });
    return service._id;
  },
});

/**
 * Actualiza el estado de un servicio (chofer asignado).
 * Al finalizar: libera al chofer, suma viaje, descuenta comisión de app y
 * genera el pago pendiente del cliente.
 */
export const updateStatus = mutation({
  args: {
    serviceId: v.id("services"),
    status: serviceStatusValidator,
  },
  handler: async (ctx, args) => {
    const { driver } = await requireDriver(ctx);

    const service = await ctx.db.get(args.serviceId);
    if (service === null) {
      throw new Error("Servicio no encontrado.");
    }
    if (service.driverId !== driver._id) {
      throw new Error("Este servicio no está asignado a ti.");
    }

    const allowed = DRIVER_TRANSITIONS[service.status];
    if (!allowed.includes(args.status)) {
      throw new Error(
        `Transición no permitida: ${service.status} -> ${args.status}.`,
      );
    }

    if (args.status === "in_progress") {
      throw new Error(
        "Para iniciar viaje debes validar el código de seguridad (startTripWithCode).",
      );
    }

    if (args.status === "heading_to_pickup") {
      if (service.advanceConfirmedAt === undefined) {
        const advanceAmount =
          service.advanceAmount ??
          (service.offeredPrice !== undefined
            ? computeClientAdvance(service.totalPrice)
            : 0);
        throw new Error(
          `Debes confirmar que recibiste el anticipo del 25% (S/${advanceAmount.toFixed(2)}) antes de salir a recoger.`,
        );
      }
      await ctx.db.patch(service._id, {
        status: "heading_to_pickup",
        headingToPickupAt: Date.now(),
      });
      await ensureServiceTracking(ctx, service._id);
      await createNotification(ctx, {
        userId: service.clientId,
        type: "driver_heading_pickup",
        title: "Tu chofer salió a recogerte",
        message: "El chofer va en camino al punto de partida.",
        serviceId: service._id,
      });
      return service._id;
    }

    if (args.status === "arrived_pickup") {
      await ctx.db.patch(service._id, {
        status: "arrived_pickup",
        arrivedPickupAt: Date.now(),
      });
      await createNotification(ctx, {
        userId: service.clientId,
        type: "driver_arrived_pickup",
        title: "Tu chofer ya llegó",
        message: "El chofer llegó al punto de partida. Comparte el código para iniciar.",
        serviceId: service._id,
      });
      return service._id;
    }

    if (args.status === "arrived_destination") {
      await ctx.db.patch(service._id, {
        status: "arrived_destination",
        arrivedDestinationAt: Date.now(),
      });
      return service._id;
    }

    if (args.status === "cancelled") {
      await ctx.db.patch(
        service._id,
        closedServicePatch("cancelled_by_staff"),
      );
      if (occupiesFirstTripsSlot(service.status)) {
        await releaseFirstTripsSlot(ctx, service.clientId);
      }
      await ctx.db.patch(driver._id, { status: "available" });
      return service._id;
    }

    // args.status === "finished"
    const finishedAt = Date.now();
    await debitCommissionForService(ctx, {
      driverId: driver._id,
      serviceId: service._id,
      commission: service.driverCommission ?? 0,
    });
    await ctx.db.patch(service._id, {
      status: "finished",
      finishedAt,
    });
    await finalizeServiceRouteArchive(ctx, service._id, finishedAt);
    await ctx.db.patch(driver._id, {
      status: "available",
      totalTrips: driver.totalTrips + 1,
    });

    await createPaymentForService(ctx, service);

    return service._id;
  },
});

/**
 * Inicia el viaje validando el código de seguridad entre cliente y chofer.
 */
export const startTripWithCode = mutation({
  args: {
    serviceId: v.id("services"),
    code: v.string(),
  },
  handler: async (ctx, args) => {
    const { driver } = await requireDriver(ctx);
    const service = await ctx.db.get(args.serviceId);
    if (service === null) {
      throw new Error("Servicio no encontrado.");
    }
    if (service.driverId !== driver._id) {
      throw new Error("Este servicio no está asignado a ti.");
    }
    if (service.status !== "arrived_pickup") {
      throw new Error("El servicio aún no está listo para iniciar viaje.");
    }
    if (service.securityCode === undefined) {
      throw new Error("Este servicio no tiene código de seguridad.");
    }
    if (args.code.trim() !== service.securityCode) {
      throw new Error("Código de seguridad incorrecto.");
    }
    const checklist = await ctx.db
      .query("serviceVehicleChecklists")
      .withIndex("by_service", (q) => q.eq("serviceId", service._id))
      .unique();
    if (checklist === null) {
      throw new Error("Debes completar el checklist de recojo antes de iniciar.");
    }
    if (
      !checklist.hasPropertyCard ||
      !checklist.hasSoat ||
      checklist.hasTechnicalInspection !== true
    ) {
      throw new Error(
        "Checklist incompleto: confirma Tarjeta de Propiedad, SOAT y Revisión técnica.",
      );
    }
    if (!hasRequiredVehiclePhotos(checklist.vehiclePhotos)) {
      throw new Error(MISSING_VEHICLE_PHOTOS_MESSAGE);
    }

    const market = await getMarketByCountry(ctx, service.origin.countryCode);
    const startedAt = Date.now();
    const hours = service.serviceHours ?? market.minServiceHours;
    const hourly = service.hourlyRateSnapshot ?? market.hourlyRate;
    const serviceEndsAt = computeServiceEndsAt(startedAt, hours);

    await ctx.db.patch(service._id, {
      status: "in_progress",
      departedWithClientAt: startedAt,
      currentStopIndex: 0,
      serviceHours: hours,
      hourlyRateSnapshot: hourly,
      serviceEndsAt,
    });
    await ensureServiceTracking(ctx, service._id);
    return {
      serviceId: service._id,
      navigationTarget: getCurrentStop({
        ...service,
        currentStopIndex: 0,
      }),
    };
  },
});

/** @deprecated Usa `serviceExtensions.requestExtension`. */
export const extendService = mutation({
  args: { serviceId: v.id("services") },
  handler: async () => {
    throw new Error(
      "Actualiza la app: la extensión se acuerda con el chofer (horas y monto).",
    );
  },
});

/**
 * Chofer confirma llegada a la parada actual; avanza a la siguiente o cierra el viaje.
 */
export const arriveAtCurrentStop = mutation({
  args: {
    serviceId: v.id("services"),
  },
  handler: async (ctx, args) => {
    const { driver } = await requireDriver(ctx);
    const service = await ctx.db.get(args.serviceId);
    if (service === null) {
      throw new Error("Servicio no encontrado.");
    }
    if (service.driverId !== driver._id) {
      throw new Error("Este servicio no está asignado a ti.");
    }
    if (service.status !== "in_progress" && service.status !== "en_route") {
      throw new Error("El viaje no está en curso.");
    }

    const stops = getServiceStops(service);
    const currentIndex = service.currentStopIndex ?? 0;
    if (currentIndex >= stops.length - 1) {
      await ctx.db.patch(service._id, {
        status: "arrived_destination",
        arrivedDestinationAt: Date.now(),
      });
      return { hasMoreStops: false as const };
    }

    const nextIndex = currentIndex + 1;
    await ctx.db.patch(service._id, { currentStopIndex: nextIndex });
    return {
      hasMoreStops: true as const,
      navigationTarget: stops[nextIndex]!,
      stopNumber: nextIndex + 1,
      totalStops: stops.length,
    };
  },
});

/**
 * Cancela un servicio (cliente dueño o admin). Libera al chofer si lo había.
 */
export const cancelService = mutation({
  args: {
    serviceId: v.id("services"),
  },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const service = await ctx.db.get(args.serviceId);
    if (service === null) {
      throw new Error("Servicio no encontrado.");
    }

    const isOwner = service.clientId === user._id;
    const access = isStaffRole(user.role)
      ? await getAccessContext(ctx, user)
      : null;
    const isAdmin =
      access !== null &&
      (access.isFullAdmin ||
        originMatchesDistrictScopes(service.origin, access.districtScopes));
    if (!isOwner && !isAdmin) {
      throw new Error("No autorizado para cancelar este servicio.");
    }
    if (isTerminalServiceStatus(service.status)) {
      throw new Error("El servicio ya está cerrado.");
    }
    if (isOwner && !isAdmin) {
      const block = clientCancelBlockReason(service);
      if (block !== null) {
        throw new Error(block);
      }
    }

    await ctx.db.patch(
      service._id,
      closedServicePatch(
        isOwner ? "cancelled_by_client" : "cancelled_by_staff",
      ),
    );
    if (occupiesFirstTripsSlot(service.status)) {
      await releaseFirstTripsSlot(ctx, service.clientId);
    }
    if (service.driverId !== undefined) {
      await ctx.db.patch(service.driverId, { status: "available" });
    }
    return service._id;
  },
});

/**
 * Servicios del chofer autenticado (app móvil, reactivo).
 */
export const listForDriver = query({
  args: {
    status: v.optional(serviceStatusValidator),
  },
  handler: async (ctx, args) => {
    const { driver } = await requireDriver(ctx);
    if (args.status !== undefined) {
      const status = args.status;
      return await ctx.db
        .query("services")
        .withIndex("by_driver_status", (q) =>
          q.eq("driverId", driver._id).eq("status", status),
        )
        .order("desc")
        .collect();
    }
    return await ctx.db
      .query("services")
      .withIndex("by_driver", (q) => q.eq("driverId", driver._id))
      .order("desc")
      .collect();
  },
});

/**
 * Servicios del cliente autenticado.
 */
export const listForClient = query({
  args: {},
  handler: async (ctx) => {
    const user = await requireUser(ctx);
    const services = await ctx.db
      .query("services")
      .withIndex("by_client", (q) => q.eq("clientId", user._id))
      .order("desc")
      .collect();

    return await Promise.all(
      services.map(async (service) => {
        let driverName: string | undefined;
        let driverPhotoUrlValue: string | null = null;
        let driverAboutMe = "";
        if (service.driverId !== undefined) {
          const driver = await ctx.db.get(service.driverId);
          if (driver !== null) {
            const driverUser = await ctx.db.get(driver.userId);
            driverName =
              driver.fullName?.trim() ||
              driverUser?.name?.trim() ||
              "Chofer";
            driverPhotoUrlValue = await driverPhotoUrl(ctx, driver, driverUser);
            driverAboutMe = driver.aboutMe?.trim() ?? "";
          }
        }
        const rating =
          service.status === "finished"
            ? await ctx.db
                .query("serviceRatings")
                .withIndex("by_service", (q) => q.eq("serviceId", service._id))
                .unique()
            : null;

        return {
          ...service,
          driverName,
          driverPhotoUrl: driverPhotoUrlValue,
          driverAboutMe,
          clientRating: rating?.score,
        };
      }),
    );
  },
});

/**
 * Cliente edita origen y/o destino con el viaje aceptado o ya en curso.
 * El chofer recibe un aviso para revisar la ruta y, si aún no salió, la tarifa.
 */
export const updateTripLocations = mutation({
  args: {
    serviceId: v.id("services"),
    origin: v.optional(locationValidator),
    destination: v.optional(locationValidator),
  },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const service = await ctx.db.get(args.serviceId);
    if (service === null) {
      throw new Error("Servicio no encontrado.");
    }
    if (service.clientId !== user._id) {
      throw new Error("No autorizado para editar este viaje.");
    }
    if (service.status !== "assigned" && service.status !== "in_progress") {
      throw new Error(
        "Puedes editar partida o destino cuando el viaje está aceptado o en curso.",
      );
    }
    if (args.origin === undefined && args.destination === undefined) {
      throw new Error("Indica el nuevo punto de partida o destino.");
    }

    const origin =
      args.origin !== undefined ? normalizeLocation(args.origin) : undefined;
    const destination =
      args.destination !== undefined
        ? normalizeLocation(args.destination)
        : undefined;

    const originChanged =
      origin !== undefined &&
      (origin.address.trim() !== service.origin.address.trim() ||
        Math.abs(origin.lat - service.origin.lat) > 0.00001 ||
        Math.abs(origin.lng - service.origin.lng) > 0.00001);

    await ctx.db.patch(service._id, {
      ...(origin !== undefined ? { origin } : {}),
      ...(destination !== undefined ? { destination } : {}),
      ...(originChanged ? { originChangedAt: Date.now() } : {}),
    });

    if (service.driverId !== undefined) {
      const driver = await ctx.db.get(service.driverId);
      if (driver !== null) {
        const parts: string[] = [];
        if (origin !== undefined) {
          parts.push(`partida: ${origin.address}`);
        }
        if (destination !== undefined) {
          parts.push(`destino: ${destination.address}`);
        }
        await createNotification(ctx, {
          userId: driver.userId,
          type: "trip_route_updated",
          title: "El cliente actualizó la ruta",
          message: `Nueva ruta — ${parts.join(" · ")}.`,
          serviceId: service._id,
        });
      }
    }

    return service._id;
  },
});

/**
 * Cliente cambia las horas pedidas mientras el viaje sigue aceptado y el chofer no salió.
 */
export const updateAssignedHours = mutation({
  args: {
    serviceId: v.id("services"),
    serviceHours: v.number(),
  },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const service = await ctx.db.get(args.serviceId);
    if (service === null) {
      throw new Error("Servicio no encontrado.");
    }
    if (service.clientId !== user._id) {
      throw new Error("No autorizado para editar este viaje.");
    }
    if (service.status !== "assigned") {
      throw new Error("Solo puedes cambiar el tiempo antes de que el chofer salga.");
    }
    if (
      !Number.isInteger(args.serviceHours) ||
      args.serviceHours < 2 ||
      args.serviceHours > 24
    ) {
      throw new Error("El tiempo mínimo es 2 horas y el máximo 24.");
    }

    await ctx.db.patch(service._id, { serviceHours: args.serviceHours });

    if (service.driverId !== undefined) {
      const driver = await ctx.db.get(service.driverId);
      if (driver !== null) {
        await createNotification(ctx, {
          userId: driver.userId,
          type: "trip_route_updated",
          title: "El cliente cambió el tiempo",
          message: `El viaje quedó en ${args.serviceHours} h.`,
          serviceId: service._id,
        });
      }
    }

    return service._id;
  },
});

/**
 * Chofer ajusta la tarifa acordada antes de confirmar el anticipo y de salir.
 */
export const reviseAssignedFare = mutation({
  args: {
    serviceId: v.id("services"),
    offeredPrice: v.number(),
  },
  handler: async (ctx, args) => {
    const { driver } = await requireDriver(ctx);
    const service = await ctx.db.get(args.serviceId);
    if (service === null || service.driverId !== driver._id) {
      throw new Error("No autorizado para cambiar esta tarifa.");
    }
    if (service.status !== "assigned") {
      throw new Error("Solo puedes cambiar la tarifa antes de salir a recoger.");
    }
    if (service.advanceConfirmedAt !== undefined) {
      throw new Error("El anticipo ya fue confirmado. La tarifa queda fija.");
    }

    const limits = await resolveOfferLimits(ctx, {
      ...(service.catalogBasePrice !== undefined
        ? { catalogBasePrice: service.catalogBasePrice }
        : {}),
      basePrice: service.basePrice,
      origin: service.origin,
    });
    const offeredPrice = Math.round(args.offeredPrice * 100) / 100;
    if (offeredPrice < limits.minOfferPrice || offeredPrice > limits.maxOfferPrice) {
      throw new Error(
        `La tarifa debe estar entre S/${limits.minOfferPrice.toFixed(2)} y S/${limits.maxOfferPrice.toFixed(2)}.`,
      );
    }

    const market = await getMarketByCountry(ctx, service.origin.countryCode);
    const commissionRate = await resolveCommissionRate(ctx, service.origin);
    const priced = resolveServiceHoursAndHourlyRate(offeredPrice, market);
    const hourlyRateSnapshot = service.hourlyRateSnapshot ?? priced.hourlyRateSnapshot;
    const commission = computePlatformCommissionForService(
      offeredPrice,
      service.discountRate,
      { commissionRate },
    );
    const balance = await getWalletBalance(ctx, driver._id);
    if (!balanceCoversCommission(balance, commission)) {
      throw new Error(
        insufficientBalanceMessage(balance, commission, commissionRate),
      );
    }
    const clientTotal = computeClientTotalForOffer(
      offeredPrice,
      service.discountRate,
      commissionRate,
    );
    const advanceAmount = computeClientAdvance(clientTotal);

    await ctx.db.patch(service._id, {
      offeredPrice,
      totalPrice: clientTotal,
      driverCommission: commission,
      advanceAmount,
      hourlyRateSnapshot,
    });

    await createNotification(ctx, {
      userId: service.clientId,
      type: "trip_route_updated",
      title: "El chofer actualizó la tarifa",
      message: `Nueva tarifa S/${offeredPrice.toFixed(2)}. Anticipo S/${advanceAmount.toFixed(2)}.`,
      serviceId: service._id,
    });

    return service._id;
  },
});

/**
 * Ganancias del chofer: viajes finalizados, comisión (descuento) y neto.
 */
export const listEarningsForDriver = query({
  args: {},
  handler: async (ctx) => {
    const { driver } = await requireDriver(ctx);
    const services = await ctx.db
      .query("services")
      .withIndex("by_driver", (q) => q.eq("driverId", driver._id))
      .collect();

    const trips = services
      .filter(
        (service) =>
          service.status === "finished" && service.finishedAt !== undefined,
      )
      .map((service) => {
        const facing = driverFacingTripMoney(service);
        return {
          serviceId: service._id,
          finishedAt: service.finishedAt as number,
          origin: service.origin.address,
          destination: service.destination.address,
          fare: facing.clientPays,
          offer: facing.offer,
          clientPays: facing.clientPays,
          commission: facing.commission,
          fullCommission: facing.fullCommission,
          net: facing.net,
          discounted: facing.discounted,
          discountLabel:
            service.discountKind === "campaign"
              ? (service.promotionName ?? "Campaña")
              : facing.discounted
                ? "Primeros viajes"
                : "",
        };
      })
      .sort((a, b) => b.finishedAt - a.finishedAt);

    const todayKey = limaDateKey(Date.now());
    const todayTrips = trips.filter(
      (trip) => limaDateKey(trip.finishedAt) === todayKey,
    );
    const weekKeys = limaWeekKeys(7);
    const weekTrips = trips.filter((trip) =>
      weekKeys.includes(limaDateKey(trip.finishedAt)),
    );
    const byDay = weekKeys.map((dayKey) => {
      const dayTrips = weekTrips.filter(
        (trip) => limaDateKey(trip.finishedAt) === dayKey,
      );
      return {
        dayKey,
        trips: dayTrips.length,
        fare: sumMoney(dayTrips.map((trip) => trip.fare)),
        commission: sumMoney(dayTrips.map((trip) => trip.commission)),
        net: sumMoney(dayTrips.map((trip) => trip.net)),
      };
    });

    return {
      today: {
        dayKey: todayKey,
        trips: todayTrips,
        fare: sumMoney(todayTrips.map((trip) => trip.fare)),
        commission: sumMoney(todayTrips.map((trip) => trip.commission)),
        net: sumMoney(todayTrips.map((trip) => trip.net)),
      },
      week: {
        days: byDay,
        trips: weekTrips.length,
        fare: sumMoney(weekTrips.map((trip) => trip.fare)),
        commission: sumMoney(weekTrips.map((trip) => trip.commission)),
        net: sumMoney(weekTrips.map((trip) => trip.net)),
      },
    };
  },
});

/**
 * Detalle de un servicio (cliente dueño, chofer asignado o admin).
 */
export const getById = query({
  args: { serviceId: v.id("services") },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const service = await ctx.db.get(args.serviceId);
    if (service === null) {
      return null;
    }
    if (isStaffRole(user.role)) {
      const access = await getAccessContext(ctx, user);
      if (
        access.isFullAdmin ||
        originMatchesDistrictScopes(service.origin, access.districtScopes)
      ) {
        return service;
      }
    }
    if (service.clientId === user._id) {
      return service;
    }
    const driver = await ctx.db
      .query("drivers")
      .withIndex("by_user", (q) => q.eq("userId", user._id))
      .unique();
    if (driver !== null && service.driverId === driver._id) {
      return service;
    }
    throw new Error("No autorizado para ver este servicio.");
  },
});

/**
 * Todos los servicios para el panel admin, con filtro opcional por estado.
 */
export const listAllForAdmin = query({
  args: {
    status: v.optional(serviceStatusValidator),
    serviceType: v.optional(serviceTypeValidator),
    requestChannel: v.optional(serviceRequestChannelValidator),
    countryCode: v.optional(v.string()),
    department: v.optional(v.string()),
    province: v.optional(v.string()),
    district: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const user = await requireStaff(ctx);
    const access = await getAccessContext(ctx, user);
    let services = await ctx.db.query("services").order("desc").collect();
    if (args.serviceType !== undefined) {
      if (args.serviceType === "app") {
        services = services.filter(
          (service) => (service.serviceType ?? "app") === "app",
        );
      } else {
        services = services.filter((service) => service.serviceType === "premium");
      }
    }
    if (args.requestChannel !== undefined) {
      services = services.filter(
        (service) => service.requestChannel === args.requestChannel,
      );
    }
    if (args.status !== undefined) {
      const status = args.status;
      services = services.filter((service) => service.status === status);
    }
    if (
      args.countryCode !== undefined ||
      args.department !== undefined ||
      args.province !== undefined ||
      args.district !== undefined
    ) {
      services = services.filter((service) =>
        matchesOriginRegion(service.origin, {
          countryCode: args.countryCode,
          department: args.department,
          province: args.province,
          district: args.district,
        }),
      );
    }
    return filterServicesByAccess(services, access);
  },
});

async function loadServiceReview(ctx: QueryCtx, service: Doc<"services">) {
  const rating = await ctx.db
    .query("serviceRatings")
    .withIndex("by_service", (q) => q.eq("serviceId", service._id))
    .unique();
  const archive = await ctx.db
    .query("serviceRouteArchives")
    .withIndex("by_service", (q) => q.eq("serviceId", service._id))
    .unique();
  const routeFileUrl =
    archive?.geoJsonStorageId !== undefined
      ? await ctx.storage.getUrl(archive.geoJsonStorageId)
      : null;
  const startedAt = service.departedWithClientAt;
  const finishedAt = service.finishedAt;
  const offers = await ctx.db
    .query("serviceOffers")
    .withIndex("by_service", (q) => q.eq("serviceId", service._id))
    .collect();
  const acceptedOffer = offers.find((offer) => offer.status === "accepted");
  const checklist = await ctx.db
    .query("serviceVehicleChecklists")
    .withIndex("by_service", (q) => q.eq("serviceId", service._id))
    .unique();

  return {
    chargedAmount: normalizeMoney(service.offeredPrice ?? service.totalPrice),
    requestedHours: service.serviceHours ?? null,
    /** Hora de inicio que eligió el cliente; define si rigió la tarifa nocturna. */
    scheduledPickupAt: service.scheduledPickupAt ?? null,
    /** Tarifa por hora con la que se cotizó (día o nocturna). */
    hourlyRate: service.hourlyRateSnapshot ?? null,
    nightRate: service.nightRateApplied === true,
    executedDurationMs:
      startedAt !== undefined && finishedAt !== undefined
        ? Math.max(finishedAt - startedAt, 0)
        : null,
    departedWithClientAt: startedAt ?? null,
    finishedAt: finishedAt ?? null,
    timeline: {
      requestedAt: service.requestedAt,
      offeredAt: acceptedOffer?.createdAt ?? null,
      chosenAt: service.assignedAt ?? null,
      advanceSentAt: service.advanceSentAt ?? null,
      advanceAt: service.advanceConfirmedAt ?? null,
      departedAt: service.headingToPickupAt ?? null,
      cancelledAt: service.cancelledAt ?? null,
      arrivedAt: service.arrivedPickupAt ?? null,
      checklistStartedAt:
        service.checklistStartedAt ?? checklist?.checkedAt ?? null,
      tripStartedAt: startedAt ?? null,
      extendedAt: service.extendedAt ?? [],
      finishedAt: finishedAt ?? null,
    },
    score: rating?.score ?? null,
    comment: rating?.comment?.trim() || null,
    driverScore: rating?.driverScore ?? null,
    driverComment: rating?.driverComment?.trim() || null,
    routeFileUrl,
    routePointCount: archive === null ? null : archive.trail.length,
    routeArchiveStatus: archive?.status ?? null,
  };
}

/**
 * Datos de revisión de un viaje: tiempos, calificaciones mutuas y archivo de ruta.
 */
export const getReviewForAdmin = query({
  args: {
    serviceId: v.id("services"),
  },
  handler: async (ctx, args) => {
    const user = await requireStaff(ctx);
    const service = await ctx.db.get(args.serviceId);
    if (service === null) {
      return null;
    }
    const access = await getAccessContext(ctx, user);
    if (
      !access.isFullAdmin &&
      !originMatchesDistrictScopes(service.origin, access.districtScopes)
    ) {
      throw new Error("No autorizado para ver este servicio.");
    }
    return await loadServiceReview(ctx, service);
  },
});

/**
 * Historial de servicios de un chofer para el panel interno:
 * cobro, horas pedidas, duración real, calificaciones mutuas y archivo de ruta.
 */
export const listHistoryForDriverAdmin = query({
  args: {
    driverId: v.id("drivers"),
  },
  handler: async (ctx, args) => {
    const user = await requireStaff(ctx);
    const access = await getAccessContext(ctx, user);
    const driver = await ctx.db.get(args.driverId);
    if (driver === null) {
      return [];
    }
    if (
      !canBrowseAllDriverRecords(user, access.isFullAdmin) &&
      !driverMatchesDistrictScopes(driver, access.districtScopes)
    ) {
      return [];
    }

    const services = await ctx.db
      .query("services")
      .withIndex("by_driver", (q) => q.eq("driverId", args.driverId))
      .order("desc")
      .collect();

    return await Promise.all(
      services.map(async (service) => {
        const review = await loadServiceReview(ctx, service);
        const client = await ctx.db.get(service.clientId);
        const clientFromParts =
          client === null
            ? ""
            : formatPeruPersonFullName({
                firstName: client.firstName ?? "",
                firstLastName: client.firstLastName ?? "",
                secondLastName: client.secondLastName ?? "",
              });
        const clientName =
          formatPersonNameForDisplay(client?.name) || clientFromParts || null;

        return {
          _id: service._id,
          status: service.status,
          closureReason: service.closureReason,
          driverId: service.driverId,
          assignedAt: service.assignedAt,
          requestedAt: service.requestedAt,
          originAddress: service.origin.address,
          destinationAddress: service.destination.address,
          ...review,
          clientName,
          passengerName: service.passengerName?.trim() || null,
        };
      }),
    );
  },
});

// ---------------------------------------------------------------------------
// Helpers internos (no exportados como funciones de Convex).
// ---------------------------------------------------------------------------

/**
 * Crea el registro de pago pendiente del cliente al finalizar el servicio.
 * Idempotente: no duplica si ya existe un pago para el servicio.
 */
async function createPaymentForService(
  ctx: MutationCtx,
  service: Doc<"services">,
): Promise<void> {
  const existing = await ctx.db
    .query("payments")
    .withIndex("by_service", (q) => q.eq("serviceId", service._id))
    .unique();
  if (existing !== null) {
    return;
  }
  const advanceAmount = service.advanceAmount ?? 0;
  const balanceDue = normalizeMoney(Math.max(service.totalPrice - advanceAmount, 0));
  await ctx.db.insert("payments", {
    serviceId: service._id,
    clientId: service.clientId,
    amount: balanceDue,
    status: "pending",
  });
}

function normalizeMoney(amount: number): number {
  return Math.round(amount * 100) / 100;
}

function sumMoney(amounts: number[]): number {
  return normalizeMoney(amounts.reduce((sum, amount) => sum + amount, 0));
}

function limaDateKey(timestamp: number): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Lima",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(timestamp));
}

function limaWeekKeys(days: number): string[] {
  const keys: string[] = [];
  const now = Date.now();
  for (let offset = 0; offset < days; offset += 1) {
    keys.push(limaDateKey(now - offset * 24 * 60 * 60 * 1000));
  }
  return keys;
}

function normalizeLocation(location: LocationInput): LocationInput {
  const countryCode = normalizeCountryCode(location.countryCode);
  return {
    address: location.address.trim(),
    lat: location.lat,
    lng: location.lng,
    countryCode,
    ...(location.department !== undefined
      ? { department: location.department }
      : {}),
    ...(location.province !== undefined ? { province: location.province } : {}),
    ...(location.district !== undefined ? { district: location.district } : {}),
  };
}

const normalizeServiceLocation = normalizeLocation;

type LocationInput = {
  address: string;
  lat: number;
  lng: number;
  countryCode?: string;
  department?: string;
  province?: string;
  district?: string;
};

function normalizeExtraDestinations(
  extraDestinations?: LocationInput[],
): LocationInput[] | undefined {
  if (extraDestinations === undefined) {
    return undefined;
  }
  const cleaned = extraDestinations
    .map((stop) => ({ ...stop, address: stop.address.trim() }))
    .filter((stop) => stop.address !== "");
  return cleaned.length > 0 ? cleaned : undefined;
}

function generateSecurityCode(): string {
  return String(Math.floor(1000 + Math.random() * 9000));
}

type ServiceClassification = {
  serviceType: "app" | "premium";
  requestChannel: "mobile_app" | "web_comercial" | "phone";
};

function unattendedServicePatch(closedAt = Date.now()) {
  return {
    status: "unattended" as const,
    cancelledAt: closedAt,
    closureReason: undefined,
  };
}

function clientCancelBlockReason(service: Doc<"services">): string | null {
  if (service.status === "pending" && service.driverId === undefined) {
    return null;
  }
  if (
    service.status === "assigned" &&
    service.advanceConfirmedAt !== undefined
  ) {
    return null;
  }
  if (service.status === "assigned") {
    return "Para cancelar un viaje aceptado, el anticipo tiene que estar pagado. Puedes cancelar sin anticipo solo mientras lo estás pidiendo y nadie aceptó.";
  }
  return "Solo puedes cancelar cuando recién lo estás pidiendo y nadie aceptó, o un viaje aceptado después de pagar el anticipo y antes de que el chofer salga.";
}

function closedServicePatch(
  closureReason: ServiceClosureReason,
  cancelledAt = Date.now(),
) {
  return {
    status: "cancelled" as const,
    cancelledAt,
    closureReason,
  };
}

/**
 * Pasa a status `unattended` registros legacy (cancelled sin chofer).
 * Uso: `npx convex run internal/services:backfillUnattendedStatus --prod`
 */
export const backfillUnattendedStatus = internalMutation({
  args: {
    serviceId: v.optional(v.id("services")),
  },
  handler: async (ctx, args) => {
    const candidates =
      args.serviceId !== undefined
        ? [await ctx.db.get(args.serviceId)].filter(
            (row): row is Doc<"services"> => row !== null,
          )
        : await ctx.db.query("services").collect();

    let updated = 0;
    for (const service of candidates) {
      if (!isUnattendedService(service) || service.status === "unattended") {
        continue;
      }
      await ctx.db.patch(service._id, {
        status: "unattended",
        closureReason: undefined,
        ...(service.cancelledAt === undefined
          ? { cancelledAt: Date.now() }
          : {}),
      });
      updated += 1;
    }
    return { updated };
  },
});

/**
 * Escribe en cada usuario el tope y los cupos ya usados.
 * Uso: `npx convex run services:backfillFirstTripsDiscount --prod`
 */
export const backfillFirstTripsDiscount = internalMutation({
  args: {},
  handler: async (ctx) => {
    const users = await ctx.db.query("users").collect();
    const services = await ctx.db.query("services").collect();
    const usedByClient = new Map<string, number>();
    for (const service of services) {
      if (!occupiesFirstTripsSlot(service.status)) {
        continue;
      }
      usedByClient.set(
        service.clientId,
        (usedByClient.get(service.clientId) ?? 0) + 1,
      );
    }
    let updated = 0;
    for (const user of users) {
      const used = usedByClient.get(user._id) ?? 0;
      const limit = user.firstTripsDiscountLimit ?? DEFAULT_FIRST_TRIPS_DISCOUNT_LIMIT;
      const rate = user.firstTripsDiscountRate ?? DEFAULT_FIRST_TRIPS_DISCOUNT_RATE;
      if (
        user.firstTripsDiscountLimit === limit &&
        user.firstTripsDiscountUsed === used &&
        user.firstTripsDiscountRate === rate
      ) {
        continue;
      }
      await ctx.db.patch(user._id, {
        firstTripsDiscountLimit: limit,
        firstTripsDiscountUsed: used,
        firstTripsDiscountRate: rate,
      });
      updated += 1;
    }
    return { users: users.length, updated };
  },
});

function resolveServiceClassification(
  userRole: Doc<"users">["role"],
  requestChannel?: "mobile_app" | "web_comercial" | "phone",
): ServiceClassification {
  if (requestChannel === "phone") {
    if (userRole !== "admin" && userRole !== "superadmin") {
      throw new Error(
        "Solo un administrador puede registrar solicitudes premium por teléfono.",
      );
    }
    return { serviceType: "premium", requestChannel: "phone" };
  }
  if (requestChannel === "web_comercial") {
    return { serviceType: "premium", requestChannel: "web_comercial" };
  }
  return { serviceType: "app", requestChannel: "mobile_app" };
}

async function buildServicePricingFields(
  ctx: MutationCtx,
  listBasePrice: number,
  origin: {
    countryCode?: string;
    department?: string;
    province?: string;
    district?: string;
  },
  firstTrips: FirstTripsDiscountState,
  /** Horas y tarifa por hora ya fijadas (día o nocturna). Sin esto se infieren del monto. */
  fixedRate?: { serviceHours: number; hourlyRate: number },
) {
  const market = await getMarketByCountry(ctx, origin.countryCode);
  const catalogBasePrice = normalizeMoney(
    fixedRate !== undefined
      ? listBasePrice
      : Math.max(listBasePrice, market.minServicePrice),
  );
  const region = {
    countryCode: resolveCountryCode(origin),
    department: origin.department ?? "",
    province: origin.province,
    district: origin.district,
  };
  const { serviceHours, hourlyRateSnapshot } = resolveServiceHoursAndHourlyRate(
    catalogBasePrice,
    market,
    fixedRate?.serviceHours,
    fixedRate?.hourlyRate,
  );
  const commissionRate = await resolveCommissionRate(ctx, origin);
  const commissionOptions = { commissionRate };

  // Un solo descuento. Si quedan primeros viajes, ese porcentaje gana y la campaña no se suma.
  if (hasFirstTripsDiscountRoom(firstTrips) && firstTrips.rate > 0) {
    const quote = quoteDriverFare(catalogBasePrice, firstTrips.rate, commissionRate);
    return {
      discountKind: "first_trips" as const,
      discountRate: quote.discountRate,
      catalogBasePrice,
      basePrice: quote.clientPays,
      totalPrice: quote.clientPays,
      driverCommission: quote.commission,
      serviceHours,
      hourlyRateSnapshot,
    };
  }

  const applied = await applyPromotionToListPrice(ctx, catalogBasePrice, region);

  if (applied === null) {
    return {
      catalogBasePrice,
      basePrice: catalogBasePrice,
      totalPrice: catalogBasePrice,
      driverCommission: computePlatformCommissionForService(
        catalogBasePrice,
        undefined,
        commissionOptions,
      ),
      serviceHours,
      hourlyRateSnapshot,
    };
  }

  return {
    discountKind: "campaign" as const,
    promotionId: applied.promotionId,
    promotionName: applied.promotionName,
    catalogBasePrice: applied.catalogBasePrice,
    basePrice: applied.basePrice,
    discountRate: applied.discountRate,
    totalPrice: applied.basePrice,
    driverCommission: computePlatformCommissionForService(
      catalogBasePrice,
      applied.discountRate,
      commissionOptions,
    ),
    serviceHours,
    hourlyRateSnapshot,
  };
}

