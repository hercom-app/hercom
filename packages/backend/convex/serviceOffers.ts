import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { computeClientAdvance } from "./lib/constants";
import { persistDriverLocation } from "./lib/driverLocation";
import { resolveDriverOfferRadiusKm } from "./lib/driverOfferDiscovery";
import {
  formatDistanceKm,
  haversineDistanceKm,
  isWithinDriverServiceRadius,
} from "./lib/geoDistance";
import { getMarketByCountry } from "./lib/markets";
import { resolveCommissionRate, resolveOfferLimits } from "./lib/offerLimits";
import {
  computeClientTotalForOffer,
  computePlatformCommissionForService,
  resolveServiceHoursAndHourlyRate,
} from "./lib/pricing";
import { requireDriver, requireUser } from "./lib/auth";
import {
  hasYapeOrPlin,
  MISSING_PAYOUT_OFFER_MESSAGE,
} from "./lib/driverPayout";
import {
  balanceCoversCommission,
  getWalletBalance,
  insufficientBalanceMessage,
} from "./driverWallets";
import { createNotification } from "./notifications";
import { scheduleAdvanceDeadline } from "./lib/advanceDeadline";
import { driverPhotoUrl } from "./lib/driverPublicPhoto";

function normalizeMoney(amount: number): number {
  return Math.round(amount * 100) / 100;
}

function generateSecurityCode(): string {
  return String(Math.floor(1000 + Math.random() * 9000));
}

/**
 * Chofer envía oferta para un servicio pendiente (una sola vez por servicio).
 * Errores de negocio (saldo, disponibilidad, etc.) se devuelven como `{ ok: false }`
 * para mostrar alerta en la app sin aparecer como fallo Convex.
 */
export const submitMyOffer = mutation({
  args: {
    serviceId: v.id("services"),
    offeredPrice: v.number(),
    driverLat: v.number(),
    driverLng: v.number(),
  },
  handler: async (ctx, args) => {
    const { driver } = await requireDriver(ctx);
    if (driver.status !== "available") {
      return {
        ok: false as const,
        message: "Debes estar disponible para ofertar.",
      };
    }
    if (!hasYapeOrPlin(driver)) {
      return {
        ok: false as const,
        message: MISSING_PAYOUT_OFFER_MESSAGE,
      };
    }

    const service = await ctx.db.get(args.serviceId);
    if (service === null) {
      return { ok: false as const, message: "Servicio no encontrado." };
    }
    // Demo/QA: se permite ofertar en solicitud propia (un solo equipo).
    if (service.status !== "pending") {
      return {
        ok: false as const,
        message: "Solo puedes ofertar servicios pendientes.",
      };
    }
    if (service.driverId !== undefined) {
      return {
        ok: false as const,
        message: "Este servicio ya tiene chofer asignado.",
      };
    }

    const { radiusKm: maxDistanceKm } = await resolveDriverOfferRadiusKm(
      ctx,
      driver,
      service.origin.countryCode,
    );
    const distanceKm =
      Math.round(
        haversineDistanceKm(
          { lat: args.driverLat, lng: args.driverLng },
          service.origin,
        ) * 10,
      ) / 10;
    if (
      !isWithinDriverServiceRadius(
        { lat: args.driverLat, lng: args.driverLng },
        service.origin,
        maxDistanceKm,
      )
    ) {
      return {
        ok: false as const,
        message: `Estás a ${formatDistanceKm(distanceKm)} del origen. Solo puedes ofertar servicios dentro de ${maxDistanceKm} km.`,
      };
    }
    await persistDriverLocation(ctx, driver._id, args.driverLat, args.driverLng);

    const offeredPrice = normalizeMoney(args.offeredPrice);
    const limits = await resolveOfferLimits(ctx, service);
    if (offeredPrice < limits.minOfferPrice) {
      return {
        ok: false as const,
        message: `La oferta debe ser mayor o igual a la tarifa de lista S/${limits.minOfferPrice.toFixed(2)}.`,
      };
    }
    if (offeredPrice > limits.maxOfferPrice) {
      return {
        ok: false as const,
        message: `La oferta no puede superar S/${limits.maxOfferPrice.toFixed(2)} (tope: tarifa base + ${Math.round(limits.maxMarkupOverBase * 100)}%${limits.districtRuleApplied ? ", regla del distrito" : ""}).`,
      };
    }

    const commissionRate = await resolveCommissionRate(ctx, service.origin);
    const commission = computePlatformCommissionForService(
      offeredPrice,
      service.discountRate,
      { commissionRate },
    );
    const balance = await getWalletBalance(ctx, driver._id);
    if (!balanceCoversCommission(balance, commission)) {
      return {
        ok: false as const,
        message: insufficientBalanceMessage(balance, commission, commissionRate),
      };
    }

    const existing = await ctx.db
      .query("serviceOffers")
      .withIndex("by_service_driver", (q) =>
        q.eq("serviceId", service._id).eq("driverId", driver._id),
      )
      .unique();

    if (existing !== null) {
      return {
        ok: false as const,
        message: "Ya enviaste una oferta para esta solicitud.",
      };
    }

    const offerId = await ctx.db.insert("serviceOffers", {
      serviceId: service._id,
      driverId: driver._id,
      offeredPrice,
      distanceKm,
      status: "pending",
      createdAt: Date.now(),
    });
    await createNotification(ctx, {
      userId: service.clientId,
      type: "offer_received",
      title: "Nueva oferta recibida",
      message: `Recibiste una oferta de S/${offeredPrice.toFixed(2)} para tu viaje.`,
      serviceId: service._id,
    });
    return { ok: true as const, offerId };
  },
});

/**
 * Ofertas pending del chofer autenticado (para no re-ofertar y mostrar monto).
 */
export const getOfferLimitsForService = query({
  args: { serviceId: v.id("services") },
  handler: async (ctx, args) => {
    await requireDriver(ctx);
    const service = await ctx.db.get(args.serviceId);
    if (service === null) {
      throw new ConvexError("Servicio no encontrado.");
    }
    return resolveOfferLimits(ctx, service);
  },
});

export const listMinePending = query({
  args: {},
  handler: async (ctx) => {
    const { driver } = await requireDriver(ctx);
    const offers = await ctx.db
      .query("serviceOffers")
      .withIndex("by_driver", (q) => q.eq("driverId", driver._id))
      .collect();
    return offers
      .filter((offer) => offer.status === "pending")
      .map((offer) => ({
        serviceId: offer.serviceId,
        offeredPrice: offer.offeredPrice,
        createdAt: offer.createdAt,
      }));
  },
});

/**
 * Cliente lista ofertas de su servicio pendiente.
 */
export const listForServiceAsClient = query({
  args: {
    serviceId: v.id("services"),
  },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const service = await ctx.db.get(args.serviceId);
    if (service === null) {
      throw new ConvexError("Servicio no encontrado.");
    }
    if (service.clientId !== user._id) {
      throw new ConvexError("No autorizado para ver ofertas de este servicio.");
    }
    const offers = await ctx.db
      .query("serviceOffers")
      .withIndex("by_service", (q) => q.eq("serviceId", service._id))
      .order("desc")
      .collect();
    const offersWithDriver = await Promise.all(
      offers.map(async (offer) => {
        const driver = await ctx.db.get(offer.driverId);
        const driverUser =
          driver !== null ? await ctx.db.get(driver.userId) : null;
        const driverName = driverUser?.name?.trim() || "Chofer Hercom";
        const vehicle = driver?.vehicle;
        const vehicleLabel =
          vehicle !== undefined
            ? [vehicle.make, vehicle.model, vehicle.year]
                .filter((part) => String(part).trim() !== "" && part !== "N/A")
                .join(" ")
            : "";
        const storedKm = offer.distanceKm;
        const distanceKm =
          storedKm !== undefined && Number.isFinite(storedKm)
            ? storedKm
            : driver?.lastLat !== undefined && driver.lastLng !== undefined
              ? Math.round(
                  haversineDistanceKm(
                    { lat: driver.lastLat, lng: driver.lastLng },
                    service.origin,
                  ) * 10,
                ) / 10
              : null;
        return {
          ...offer,
          driverStatus: driver?.status ?? "offline",
          driverName: driver?.fullName?.trim() || driverName,
          driverRating: driver?.rating ?? 0,
          driverTrips: driver?.totalTrips ?? 0,
          driverPlate: vehicle?.plate !== "N/A" ? (vehicle?.plate ?? "") : "",
          driverVehicle: vehicleLabel,
          driverColor: vehicle?.color?.trim() ?? "",
          driverAboutMe: driver?.aboutMe?.trim() ?? "",
          driverPhotoUrl:
            driver !== null ? await driverPhotoUrl(ctx, driver, driverUser) : null,
          driverDni: driver?.dni?.trim() ?? "",
          driverYape: driver?.yape?.trim() ?? "",
          driverPlin: driver?.plin?.trim() ?? "",
          driverBankAccount1: driver?.bankAccount1?.trim() ?? "",
          driverBankAccount2: driver?.bankAccount2?.trim() ?? "",
          driverBankAccount3: driver?.bankAccount3?.trim() ?? "",
          driverPhone: driverUser?.phone?.trim() ?? "",
          distanceKm,
          canAccept:
            offer.status === "pending" &&
            driver !== null &&
            driver.status === "available" &&
            hasYapeOrPlin(driver),
          unavailableReason:
            offer.status !== "pending"
              ? null
              : driver === null || driver.status !== "available"
                ? "El chofer ya no está disponible."
                : !hasYapeOrPlin(driver)
                  ? "Este chofer no tiene Yape ni Plin para el anticipo. Elige otra oferta."
                  : null,
        };
      }),
    );
    return offersWithDriver;
  },
});

/**
 * Cliente acepta oferta y se asigna chofer automáticamente.
 */
export const acceptOffer = mutation({
  args: {
    serviceId: v.id("services"),
    offerId: v.id("serviceOffers"),
  },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const service = await ctx.db.get(args.serviceId);
    if (service === null) {
      throw new ConvexError("Servicio no encontrado.");
    }
    if (service.clientId !== user._id) {
      throw new ConvexError("No autorizado para aceptar ofertas de este servicio.");
    }
    if (service.status !== "pending") {
      throw new ConvexError("El servicio ya no acepta ofertas.");
    }

    const offer = await ctx.db.get(args.offerId);
    if (offer === null || offer.serviceId !== service._id) {
      throw new ConvexError("Oferta no encontrada para este servicio.");
    }
    if (offer.status !== "pending") {
      throw new ConvexError("Esta oferta ya fue respondida.");
    }

    const driver = await ctx.db.get(offer.driverId);
    if (driver === null) {
      throw new ConvexError("Chofer no encontrado.");
    }
    if (driver.status !== "available") {
      throw new ConvexError("El chofer ya no está disponible.");
    }
    if (!hasYapeOrPlin(driver)) {
      throw new ConvexError(
        "Este chofer no tiene Yape ni Plin para el anticipo. Elige otra oferta.",
      );
    }

    const market = await getMarketByCountry(ctx, service.origin.countryCode);
    const commissionRate = await resolveCommissionRate(ctx, service.origin);
    // Horas y tarifa por hora quedaron fijadas al pedir el servicio (día o nocturna);
    // la oferta del chofer no las cambia.
    const { serviceHours, hourlyRateSnapshot } = resolveServiceHoursAndHourlyRate(
      offer.offeredPrice,
      market,
      service.serviceHours,
      service.hourlyRateSnapshot,
    );
    const commission = computePlatformCommissionForService(
      offer.offeredPrice,
      service.discountRate,
      { commissionRate },
    );
    const clientTotal = computeClientTotalForOffer(
      offer.offeredPrice,
      service.discountRate,
      commissionRate,
    );
    const advanceAmount = computeClientAdvance(clientTotal);
    const balance = await getWalletBalance(ctx, driver._id);
    if (!balanceCoversCommission(balance, commission)) {
      throw new ConvexError(
        "Este chofer no puede tomar el viaje ahora. Elige otra oferta.",
      );
    }

    const securityCode = generateSecurityCode();
    await ctx.db.patch(service._id, {
      driverId: driver._id,
      offeredPrice: offer.offeredPrice,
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
    await ctx.db.patch(offer._id, {
      status: "accepted",
      respondedAt: Date.now(),
    });

    const pendingOffers = await ctx.db
      .query("serviceOffers")
      .withIndex("by_service_status", (q) =>
        q.eq("serviceId", service._id).eq("status", "pending"),
      )
      .collect();
    await Promise.all(
      pendingOffers
        .filter((pending) => pending._id !== offer._id)
        .map((pending) =>
          ctx.db.patch(pending._id, {
            status: "rejected",
            respondedAt: Date.now(),
          }),
        ),
    );

    await createNotification(ctx, {
      userId: driver.userId,
      type: "trip_confirmed_driver",
      title: "Viaje confirmado",
      message: `El cliente aceptó tu oferta. Anticipo a recibir: S/${advanceAmount.toFixed(2)} (25%). Código de inicio: ${securityCode}.`,
      serviceId: service._id,
    });
    await createNotification(ctx, {
      userId: user._id,
      type: "trip_confirmed_client",
      title: "Chofer confirmado",
      message: `Tu viaje fue confirmado. Entrega S/${advanceAmount.toFixed(2)} de anticipo (25%) antes de que salga. Código de inicio: ${securityCode}.`,
      serviceId: service._id,
    });
    await scheduleAdvanceDeadline(ctx, service._id);

    return service._id;
  },
});

/**
 * Mis ofertas como chofer.
 */
export const listMine = query({
  args: {},
  handler: async (ctx) => {
    const { driver } = await requireDriver(ctx);
    return await ctx.db
      .query("serviceOffers")
      .withIndex("by_driver", (q) => q.eq("driverId", driver._id))
      .order("desc")
      .collect();
  },
});
