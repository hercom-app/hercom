import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";
import { authTables } from "@convex-dev/auth/server";
import { driverTopUpPackageIdValidator } from "./lib/driverTopUpPackages";

/**
 * Validadores reutilizables para los "enums" del dominio.
 * Se exportan para reutilizarlos en los args de las funciones (queries/mutations).
 */
export const userRoleValidator = v.union(
  v.literal("client"),
  v.literal("driver"),
  v.literal("admin"),
  v.literal("superadmin"),
  /** Recursos humanos: solo expedientes de choferes (sin viajes ni ingresos). */
  v.literal("hr"),
  /** Operación diaria. Igual que gerencia, sin maestros (tipo de cambio, descuentos, promociones). */
  v.literal("operations"),
);

export const districtScopeValidator = v.object({
  countryCode: v.string(),
  department: v.string(),
  province: v.string(),
  district: v.string(),
});

export const driverStatusValidator = v.union(
  v.literal("available"),
  v.literal("busy"),
  v.literal("offline"),
);

export const serviceStatusValidator = v.union(
  v.literal("pending"),
  v.literal("assigned"),
  v.literal("heading_to_pickup"),
  v.literal("arrived_pickup"),
  v.literal("in_progress"),
  v.literal("arrived_destination"),
  // Legacy status kept for backward compatibility.
  v.literal("en_route"),
  v.literal("finished"),
  /** Expiró el TTL (2 h) sin chofer; distinto de cancelación por usuario. */
  v.literal("unattended"),
  v.literal("cancelled"),
);

export const paymentStatusValidator = v.union(
  v.literal("pending"),
  v.literal("paid"),
);

/** Medio con el que cliente y chofer registran cobros P2P (adelanto o saldo). */
export const tripPaymentMethodValidator = v.union(
  v.literal("cash"),
  v.literal("yape"),
  v.literal("plin"),
  v.literal("card"),
);

export const payoutStatusValidator = v.union(
  v.literal("pending"),
  v.literal("paid"),
);

export const walletTransactionTypeValidator = v.union(
  v.literal("top_up"),
  v.literal("commission_debit"),
  /** Legacy: consumo de un viaje prepagado. */
  v.literal("trip_debit"),
);

export const walletTopUpOrderStatusValidator = v.union(
  v.literal("pending"),
  v.literal("paid"),
  v.literal("failed"),
  v.literal("expired"),
);

export const serviceOfferStatusValidator = v.union(
  v.literal("pending"),
  v.literal("accepted"),
  v.literal("rejected"),
);

/** Tipo comercial del servicio: app (autoservicio) o premium (gestionado). */
export const serviceTypeValidator = v.union(
  v.literal("app"),
  v.literal("premium"),
);

/** Canal por el que se registró la solicitud. */
export const serviceRequestChannelValidator = v.union(
  v.literal("mobile_app"),
  v.literal("web_comercial"),
  v.literal("phone"),
);

/** Motivo cuando status = cancelled (no aplica a status = unattended). */
export const serviceClosureReasonValidator = v.union(
  v.literal("cancelled_by_client"),
  v.literal("cancelled_by_staff"),
  /** El cliente no pagó el anticipo en 10 minutos. */
  v.literal("advance_not_paid"),
  /** Legacy: antes se guardaba cancelled + este motivo. */
  v.literal("unattended"),
);

export const notificationTypeValidator = v.union(
  v.literal("offer_received"),
  v.literal("trip_confirmed_driver"),
  v.literal("trip_confirmed_client"),
  v.literal("driver_heading_pickup"),
  v.literal("driver_arrived_pickup"),
  v.literal("advance_confirmed"),
  v.literal("advance_sent"),
  v.literal("advance_reminder"),
  v.literal("advance_timeout"),
  v.literal("pickup_reminder_3h"),
  v.literal("pickup_reminder_2h"),
  v.literal("trip_route_updated"),
  v.literal("trip_extended"),
  v.literal("extension_requested"),
  v.literal("extension_countered"),
  v.literal("extension_accepted"),
  v.literal("extension_rejected"),
  v.literal("service_message"),
  v.literal("trip_call"),
  v.literal("support_reply"),
);

export const checklistPhaseValidator = v.union(
  v.literal("pickup"),
);

/** 6 tomas de recojo: 4 exteriores + interior + odómetro. */
export const vehiclePhotoSlotValidator = v.union(
  v.literal("front"),
  v.literal("rear"),
  v.literal("left"),
  v.literal("right"),
  v.literal("interior"),
  v.literal("odometer"),
);

export const vehicleChecklistPhotoValidator = v.object({
  slot: vehiclePhotoSlotValidator,
  storageId: v.id("_storage"),
});

export const sexValidator = v.union(v.literal("M"), v.literal("F"));

export const driverApplicationStatusValidator = v.union(
  v.literal("pending"),
  v.literal("approved"),
  v.literal("rejected"),
);

/** Atributos comerciales que el panel habilita en un chofer. */
export const driverServiceAttributeValidator = v.union(
  v.literal("premium"),
  v.literal("corporativo"),
  v.literal("seguro"),
  v.literal("flota"),
);

export const locationValidator = v.object({
  address: v.string(),
  lat: v.number(),
  lng: v.number(),
  /** ISO 3166-1 alpha-2 (ej. PE). Default PE si no se envía. */
  countryCode: v.optional(v.string()),
  /** Nivel 1: departamento (PE), estado, etc. */
  department: v.optional(v.string()),
  /** Nivel 2: provincia (PE), municipio, etc. */
  province: v.optional(v.string()),
  /** Nivel 3: distrito (PE), comuna, etc. */
  district: v.optional(v.string()),
});

export default defineSchema({
  // Tablas internas de Convex Auth (sessions, accounts, verificaciones, etc.).
  ...authTables,

  /**
   * Clientes y administradores. Sobrescribe la tabla `users` por defecto de
   * Convex Auth para añadir `role` y `phone`. Los campos de auth deben
   * permanecer opcionales tal como los espera el provider.
   */
  users: defineTable({
    name: v.optional(v.string()),
    email: v.optional(v.string()),
    phone: v.optional(v.string()),
    image: v.optional(v.string()),
    emailVerificationTime: v.optional(v.number()),
    phoneVerificationTime: v.optional(v.number()),
    isAnonymous: v.optional(v.boolean()),
    role: userRoleValidator,
    /** Token Expo Push para notificaciones del sistema. */
    expoPushToken: v.optional(v.string()),
    /** Identidad declarada (DNI y nombres). RENIEC se verifica en el panel interno. */
    dni: v.optional(v.string()),
    firstName: v.optional(v.string()),
    firstLastName: v.optional(v.string()),
    secondLastName: v.optional(v.string()),
    /** Selfie de identidad del cliente (obligatoria para pedir servicio). */
    selfieStorageId: v.optional(v.id("_storage")),
    identityVerifiedAt: v.optional(v.number()),
    /** Años manejando (declarado en inscripción chofer). */
    yearsDrivingExperience: v.optional(v.number()),
    /** Consultas RENIEC desde app chofer (máx. 2, luego bloqueo 8 h). */
    reniecDriverLookupCount: v.optional(v.number()),
    reniecDriverLookupBlockedUntil: v.optional(v.number()),
    /**
     * Cupo de descuento de primeros viajes de este cliente.
     * 3 si nunca se escribió. Se guarda aquí para no tener el tope solo en código.
     */
    firstTripsDiscountLimit: v.optional(v.number()),
    /**
     * Cuántos servicios de este cliente ocupan cupo ahora.
     * Suma al crear un viaje y resta al cancelarlo o marcarlo no atendido.
     */
    firstTripsDiscountUsed: v.optional(v.number()),
    /**
     * Porcentaje del descuento de primeros viajes (0.15 = 15%).
     * No se suma a una campaña de fechas. Si faltaba, se escribe 0.15.
     */
    firstTripsDiscountRate: v.optional(v.number()),
  })
    .index("email", ["email"])
    .index("phone", ["phone"])
    .index("by_dni", ["dni"]),

  /**
   * Casa y pocos favoritos del cliente.
   * Tabla propia: `users` es el documento de auth/identidad y no debe
   * reescribirse en cada alta o cambio de un lugar. Una casa por usuario
   * y hasta 4 favoritos; la mutación impone ese tope.
   */
  savedPlaces: defineTable({
    userId: v.id("users"),
    kind: v.union(v.literal("home"), v.literal("favorite")),
    label: v.string(),
    address: v.string(),
    lat: v.number(),
    lng: v.number(),
    updatedAt: v.number(),
  }).index("by_user", ["userId"]),

  /**
   * Zonas asignadas a un admin operativo.
   * Distrito vacío = toda la provincia. Un admin puede mezclar provincias.
   */
  adminDistrictScopes: defineTable({
    userId: v.id("users"),
    countryCode: v.string(),
    department: v.string(),
    province: v.string(),
    district: v.string(),
  }).index("by_user", ["userId"]),

  /**
   * Choferes. Cada chofer está ligado 1:1 a un `user`.
   */
  drivers: defineTable({
    userId: v.id("users"),
    status: driverStatusValidator,
    vehicle: v.object({
      make: v.string(),
      model: v.string(),
      plate: v.string(),
      year: v.number(),
      color: v.optional(v.string()),
    }),
    licenseNumber: v.string(),
    licenseExpiry: v.number(),
    rating: v.number(),
    totalTrips: v.number(),
    // Datos de cobro (anticipo 25% del cliente → chofer).
    fullName: v.optional(v.string()),
    dni: v.optional(v.string()),
    yearsDrivingExperience: v.optional(v.number()),
    yape: v.optional(v.string()),
    plin: v.optional(v.string()),
    bankAccount1: v.optional(v.string()),
    bankAccount2: v.optional(v.string()),
    bankAccount3: v.optional(v.string()),
    /** Zona de operación del chofer (país + niveles 1/2/3). */
    countryCode: v.optional(v.string()),
    department: v.optional(v.string()),
    province: v.optional(v.string()),
    district: v.optional(v.string()),
    /** Última ubicación reportada (ofertas / disponibilidad). */
    lastLat: v.optional(v.number()),
    lastLng: v.optional(v.number()),
    lastLocationAt: v.optional(v.number()),
    /** Radio de búsqueda elegido por el chofer (km); tope = máximo del mercado. */
    offerRadiusKm: v.optional(v.number()),
    /** N.° licencia de armas (vacío = no declara). */
    firearmsLicenseNumber: v.optional(v.string()),
    additionalLanguage1: v.optional(v.string()),
    additionalLanguage2: v.optional(v.string()),
    additionalLanguage3: v.optional(v.string()),
    additionalLanguage4: v.optional(v.string()),
    /** Foto que ve el cliente en las ofertas. */
    publicPhotoStorageId: v.optional(v.id("_storage")),
    /** Texto breve que ve el cliente junto a la oferta. */
    aboutMe: v.optional(v.string()),
    /** Premium, corporativo, seguro y/o flota. Se puede cambiar en cualquier momento. */
    serviceAttributes: v.optional(v.array(driverServiceAttributeValidator)),
  })
    .index("by_user", ["userId"])
    .index("by_status", ["status"]),

  /**
   * Solicitudes de registro de chofer (identidad declarada + brevete + documentos).
   */
  driverApplications: defineTable({
    userId: v.id("users"),
    dni: v.string(),
    firstName: v.string(),
    firstLastName: v.string(),
    secondLastName: v.string(),
    sex: sexValidator,
    /** Fecha de nacimiento ISO `YYYY-MM-DD`. Ausente en solicitudes antiguas. */
    birthDate: v.optional(v.string()),
    licenseNumber: v.string(),
    licenseCategory: v.string(),
    /** Años de experiencia manejando (declarado por el postulante). */
    drivingExperienceYears: v.optional(v.number()),
    licenseFormat: v.optional(
      v.union(v.literal("physical"), v.literal("digital")),
    ),
    licensePhotoIds: v.array(v.id("_storage")),
    licensePdfId: v.optional(v.id("_storage")),
    /** Vehículo habitual: auto o camioneta (checklist de registro). */
    vehicleBodyType: v.optional(
      v.union(v.literal("auto"), v.literal("camioneta")),
    ),
    /** PDF del CUL (Certificado Único Laboral, MTPE). */
    culPdfId: v.id("_storage"),
    /** PDF del récord de conductor (MTC). Ausente en solicitudes antiguas. */
    conductorRecordPdfId: v.optional(v.id("_storage")),
    countryCode: v.optional(v.string()),
    department: v.optional(v.string()),
    province: v.optional(v.string()),
    district: v.optional(v.string()),
    status: driverApplicationStatusValidator,
    submittedAt: v.number(),
    reviewedAt: v.optional(v.number()),
    /** Firma digital (casilla) de autorización de datos personales. */
    personalDataConsentAt: v.optional(v.number()),
    personalDataConsentText: v.optional(v.string()),
    /** Nombres ingresados a mano porque la consulta DNI (Factiliza) no estaba disponible. */
    reniecManualEntry: v.optional(v.boolean()),
    firearmsLicenseNumber: v.optional(v.string()),
    additionalLanguage1: v.optional(v.string()),
    additionalLanguage2: v.optional(v.string()),
    additionalLanguage3: v.optional(v.string()),
    additionalLanguage4: v.optional(v.string()),
    /** Premium, corporativo, seguro y/o flota. Se puede cambiar en cualquier momento. */
    serviceAttributes: v.optional(v.array(driverServiceAttributeValidator)),
  })
    .index("by_user", ["userId"])
    .index("by_dni", ["dni"])
    .index("by_status", ["status"]),

  /**
   * Solicitudes de viaje (servicios de chofer).
   */
  services: defineTable({
    clientId: v.id("users"),
    driverId: v.optional(v.id("drivers")),
    origin: locationValidator,
    destination: locationValidator,
    extraDestinations: v.optional(v.array(locationValidator)),
    // Índice de parada activa durante el viaje (0 = destino principal).
    currentStopIndex: v.optional(v.number()),
    // Lo que paga el cliente sobre la tarifa de lista, ya con descuento si entró.
    basePrice: v.number(),
    // Tarifa de lista, sin descuento. La oferta del chofer no puede bajar de esto.
    catalogBasePrice: v.optional(v.number()),
    /**
     * Descuento de este servicio (0.15 = 15%).
     * Se copia de `promotions.discountRate` al crear la solicitud.
     * Ausente = este viaje no tiene descuento.
     * No cuenta los primeros viajes: ese cupo se calcula contando filas de `services`.
     */
    discountRate: v.optional(v.number()),
    /**
     * Un solo descuento por viaje. No se acumulan.
     * first_trips = cupo del cliente. campaign = promoción de fechas.
     */
    discountKind: v.optional(
      v.union(v.literal("first_trips"), v.literal("campaign")),
    ),
    promotionId: v.optional(v.id("promotions")),
    promotionName: v.optional(v.string()),
    // Tarifa ofertada por el chofer y aceptada por el cliente.
    offeredPrice: v.optional(v.number()),
    // Código de seguridad compartido (cliente/chofer) para iniciar viaje.
    securityCode: v.optional(v.string()),
    totalPrice: v.number(),
    // Comisión de plataforma (intermediación) descontada del saldo del chofer.
    driverCommission: v.number(),
    // Adelanto del 25% sobre tarifa ofertada; el cliente lo paga al chofer antes de salir.
    advanceAmount: v.optional(v.number()),
    /** Cliente confirmó que envió el adelanto (25%). */
    advanceSentAt: v.optional(v.number()),
    /** Aviso de 5 minutos si aún no registró el anticipo. */
    advanceReminderSentAt: v.optional(v.number()),
    advancePaymentMethod: v.optional(tripPaymentMethodValidator),
    /** Chofer confirmó que recibió el adelanto. */
    advanceConfirmedAt: v.optional(v.number()),
    // Clasificación del viaje para operación y tablero admin.
    serviceType: v.optional(serviceTypeValidator),
    requestChannel: v.optional(serviceRequestChannelValidator),
    status: serviceStatusValidator,
    notes: v.optional(v.string()),
    /** true = el viaje es para quien lo pide. false = para otra persona. Ausente = para el titular. */
    forSelf: v.optional(v.boolean()),
    /** Nombre de quien usa el servicio (el cliente o la otra persona). */
    passengerName: v.optional(v.string()),
    /** Teléfono de quien usa el servicio. */
    passengerPhone: v.optional(v.string()),
    /** Inicio deseado del servicio (ms), indicado por el cliente al pedir. */
    scheduledPickupAt: v.optional(v.number()),
    pickupReminder3hSentAt: v.optional(v.number()),
    pickupReminder2hSentAt: v.optional(v.number()),
    requestedAt: v.number(),
    assignedAt: v.optional(v.number()),
    headingToPickupAt: v.optional(v.number()),
    arrivedPickupAt: v.optional(v.number()),
    /** Primera apertura del checklist de recojo (antes de guardarlo). */
    checklistStartedAt: v.optional(v.number()),
    departedWithClientAt: v.optional(v.number()),
    arrivedDestinationAt: v.optional(v.number()),
    finishedAt: v.optional(v.number()),
    cancelledAt: v.optional(v.number()),
    closureReason: v.optional(serviceClosureReasonValidator),
    /** Horas contratadas (mín. mercado; crece con extensiones). */
    serviceHours: v.optional(v.number()),
    /** Tarifa horaria al crear/aceptar oferta (para comisión por tramos). */
    hourlyRateSnapshot: v.optional(v.number()),
    /** true si la hora de inicio cayó en la franja nocturna y rigió la tarifa nocturna. */
    nightRateApplied: v.optional(v.boolean()),
    /** Fin del tiempo contratado (ms); se fija al iniciar viaje con cliente. */
    serviceEndsAt: v.optional(v.number()),
    /** Cada aviso de extensión (+1 h), en orden, con fecha y hora. */
    extendedAt: v.optional(v.array(v.number())),
    /** El cliente cambió el punto de recojo después de confirmar el viaje. */
    originChangedAt: v.optional(v.number()),
  })
    .index("by_client", ["clientId"])
    .index("by_driver", ["driverId"])
    .index("by_status", ["status"])
    .index("by_driver_status", ["driverId", "status"])
    .index("by_service_type", ["serviceType"]),

  /**
   * Ofertas de choferes sobre servicios pendientes (flujo tipo inDriver).
   */
  serviceOffers: defineTable({
    serviceId: v.id("services"),
    driverId: v.id("drivers"),
    offeredPrice: v.number(),
    /** Km en línea recta chofer → recojo, en el momento de la oferta. */
    distanceKm: v.optional(v.number()),
    status: serviceOfferStatusValidator,
    createdAt: v.number(),
    respondedAt: v.optional(v.number()),
  })
    .index("by_service", ["serviceId"])
    .index("by_driver", ["driverId"])
    .index("by_service_status", ["serviceId", "status"])
    .index("by_service_driver", ["serviceId", "driverId"]),

  /** Extensión de horas en viaje: el cliente propone monto; el chofer acepta o contraoferta. */
  serviceExtensionRequests: defineTable({
    serviceId: v.id("services"),
    clientId: v.id("users"),
    driverId: v.id("drivers"),
    extraHours: v.number(),
    /** Lo que el cliente propone pagar por el tramo extra (con descuento si aplica). */
    clientAmount: v.number(),
    /** Contraoferta del chofer (solo si status = countered). */
    driverAmount: v.optional(v.number()),
    status: v.union(
      v.literal("pending_driver"),
      v.literal("countered"),
      v.literal("accepted"),
      v.literal("rejected"),
    ),
    createdAt: v.number(),
    respondedAt: v.optional(v.number()),
  })
    .index("by_service", ["serviceId"])
    .index("by_service_status", ["serviceId", "status"]),

  /**
   * Historial de pagos de los clientes (uno por servicio).
   */
  payments: defineTable({
    serviceId: v.id("services"),
    clientId: v.id("users"),
    amount: v.number(),
    method: v.optional(tripPaymentMethodValidator),
    status: paymentStatusValidator,
    /** Cliente indicó si el saldo se pagó con el mismo medio que el adelanto. */
    sameMethodAsAdvance: v.optional(v.boolean()),
    /** Cliente confirmó el pago del saldo al finalizar. */
    clientPaidAt: v.optional(v.number()),
    /** Chofer confirmó que recibió el saldo (al calificar / cerrar). */
    driverReceivedAt: v.optional(v.number()),
    paidAt: v.optional(v.number()),
  })
    .index("by_service", ["serviceId"])
    .index("by_client", ["clientId"])
    .index("by_status", ["status"]),

  /**
   * Control de comisiones acumuladas y liquidadas por chofer.
   */
  payouts: defineTable({
    driverId: v.id("drivers"),
    accumulatedAmount: v.number(),
    paidAmount: v.number(),
    status: payoutStatusValidator,
    periodStart: v.optional(v.number()),
    periodEnd: v.optional(v.number()),
    paidAt: v.optional(v.number()),
  })
    .index("by_driver", ["driverId"])
    .index("by_status", ["status"])
    .index("by_driver_status", ["driverId", "status"]),

  /**
   * Saldo en soles del chofer para la comisión de Hercom.
   * `balance` = caché de `sum(top_up) − sum(commission_debit)` en `walletTransactions`.
   * Puede quedar negativo hasta el piso (S/-15).
   */
  driverWallets: defineTable({
    driverId: v.id("drivers"),
    /** Saldo en soles (recargas a Hercom menos comisiones). */
    balance: v.optional(v.number()),
    /** Legacy: viajes prepagados. Ya no habilita ni cobra servicios. */
    tripCredits: v.optional(v.number()),
    updatedAt: v.number(),
  }).index("by_driver", ["driverId"]),

  /**
   * Cobro Mercado Pago (Checkout Pro) antes de acreditar la billetera del chofer.
   * `lyraOrderId` / `formToken`: legacy de nombres → external_reference y preference_id.
   */
  walletTopUpOrders: defineTable({
    driverId: v.id("drivers"),
    userId: v.id("users"),
    amountPen: v.number(),
    lyraOrderId: v.string(),
    formToken: v.string(),
    status: walletTopUpOrderStatusValidator,
    customerEmail: v.optional(v.string()),
    createdAt: v.number(),
    updatedAt: v.number(),
    paidAt: v.optional(v.number()),
  })
    .index("by_lyra_order", ["lyraOrderId"])
    .index("by_driver", ["driverId"])
    .index("by_driver_status", ["driverId", "status"]),

  /**
   * Movimientos del saldo del chofer.
   * - `top_up`: recarga de soles; `amount` y `pricePenPaid` = monto acreditado.
   * - `commission_debit`: comisión del viaje; `amount` = soles descontados.
   * - `trip_debit`: legacy del modelo por viajes.
   */
  walletTransactions: defineTable({
    driverId: v.id("drivers"),
    type: walletTransactionTypeValidator,
    /** Soles del movimiento (siempre positivo). En `trip_debit` legacy era la cantidad de viajes. */
    amount: v.number(),
    /** Legacy: viajes del paquete. */
    tripsPurchased: v.optional(v.number()),
    packageId: v.optional(driverTopUpPackageIdValidator),
    pricePenPaid: v.optional(v.number()),
    /** Legacy: viajes restantes después del movimiento. */
    tripsAfter: v.optional(v.number()),
    /** Saldo en soles después del movimiento. */
    balanceAfter: v.optional(v.number()),
    serviceId: v.optional(v.id("services")),
    createdByUserId: v.optional(v.id("users")),
    note: v.optional(v.string()),
    createdAt: v.number(),
  })
    .index("by_driver", ["driverId"])
    .index("by_driver_created", ["driverId", "createdAt"])
    .index("by_type_created", ["type", "createdAt"])
    .index("by_service", ["serviceId"]),

  /**
   * Notificaciones in-app para cliente y chofer.
   */
  notifications: defineTable({
    userId: v.id("users"),
    type: notificationTypeValidator,
    title: v.string(),
    message: v.string(),
    serviceId: v.optional(v.id("services")),
    readAt: v.optional(v.number()),
    createdAt: v.number(),
  })
    .index("by_user", ["userId"])
    .index("by_user_created", ["userId", "createdAt"]),

  /**
   * Checklist de vehiculo/documentos al recoger al cliente.
   * damageMarks: puntos 0–1 sobre canvas (anterior / posterior / lateral).
   * vehiclePhotos: 6 tomas en Convex Storage (frente, posterior, laterales, interior, odómetro).
   */
  serviceVehicleChecklists: defineTable({
    serviceId: v.id("services"),
    driverId: v.id("drivers"),
    phase: checklistPhaseValidator,
    hasVehicleDamage: v.boolean(),
    damageNotes: v.optional(v.string()),
    damageMarks: v.optional(
      v.array(
        v.object({
          view: v.union(
            v.literal("front"),
            v.literal("rear"),
            v.literal("side"),
            v.literal("diagram"),
          ),
          x: v.number(),
          y: v.number(),
        }),
      ),
    ),
    hasPropertyCard: v.boolean(),
    hasSoat: v.boolean(),
    hasTechnicalInspection: v.optional(v.boolean()),
    vehicleMake: v.optional(v.string()),
    vehicleModel: v.optional(v.string()),
    vehicleYear: v.optional(v.number()),
    hasInsurance: v.optional(v.boolean()),
    insuranceNotes: v.optional(v.string()),
    vehiclePhotos: v.optional(v.array(vehicleChecklistPhotoValidator)),
    checkedAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_service", ["serviceId"])
    .index("by_driver", ["driverId"]),

  /**
   * Valoraciones mutuas al finalizar (1–5 estrellas por parte).
   * `score`: cliente → chofer. `driverScore`: chofer → cliente.
   */
  serviceRatings: defineTable({
    serviceId: v.id("services"),
    clientId: v.id("users"),
    driverId: v.id("drivers"),
    score: v.optional(v.number()),
    comment: v.optional(v.string()),
    clientRatedAt: v.optional(v.number()),
    driverScore: v.optional(v.number()),
    driverComment: v.optional(v.string()),
    driverRatedAt: v.optional(v.number()),
    /** Etiquetas que eligió el cliente al valorar al chofer. */
    clientTagIds: v.optional(v.array(v.id("ratingTags"))),
    /** Texto de esas etiquetas al momento de valorar, para el historial. */
    clientTagLabels: v.optional(v.array(v.string())),
    /** Etiquetas que eligió el chofer al valorar al cliente. */
    driverTagIds: v.optional(v.array(v.id("ratingTags"))),
    driverTagLabels: v.optional(v.array(v.string())),
    createdAt: v.number(),
  })
    .index("by_service", ["serviceId"])
    .index("by_driver", ["driverId"])
    .index("by_client", ["clientId"]),

  /**
   * Comentarios predeterminados de valoración.
   * `audience: "driver"`: el cliente valora al chofer.
   * `audience: "client"`: el chofer valora al cliente.
   */
  ratingTags: defineTable({
    slug: v.string(),
    audience: v.union(v.literal("driver"), v.literal("client")),
    label: v.string(),
    tone: v.union(v.literal("positive"), v.literal("negative")),
    sortOrder: v.number(),
    active: v.boolean(),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_slug", ["slug"])
    .index("by_audience", ["audience", "sortOrder"]),

  /**
   * Configuración comercial por país (moneda local y tipo de cambio a USD).
   */
  markets: defineTable({
    countryCode: v.string(),
    name: v.string(),
    currencyCode: v.string(),
    currencySymbol: v.string(),
    /** Moneda local por 1 USD (ej. 3.75 PEN/USD). */
    usdExchangeRate: v.number(),
    hourlyRate: v.number(),
    /** Tarifa nocturna activa (se aplica según la hora de inicio del servicio). */
    nightRateEnabled: v.optional(v.boolean()),
    /** Tarifa por hora dentro de la franja nocturna. */
    nightHourlyRate: v.optional(v.number()),
    /** Hora local (0-23) en que empieza la franja nocturna. Defecto 23. */
    nightStartHour: v.optional(v.number()),
    /** Hora local (0-23) en que termina; a esa hora ya rige la tarifa de día. Defecto 5. */
    nightEndHour: v.optional(v.number()),
    minServiceHours: v.number(),
    /** Comisión por defecto del país. El cobro vigente usa 25% salvo regla de distrito. */
    commissionRate: v.number(),
    /** Legacy: comisión desde la 3.ª hora. El cobro actual es un porcentaje plano. */
    commissionRateFromHour3: v.optional(v.number()),
    /** Legacy: comisión desde la 8.ª hora. El cobro actual es un porcentaje plano. */
    commissionRateFromHour8: v.optional(v.number()),
    commissionFromHour3: v.optional(v.number()),
    commissionFromHour8: v.optional(v.number()),
    /** Tope de recargo del chofer sobre tarifa base (0.5 = +50%). */
    maxDriverMarkupOverBase: v.optional(v.number()),
    /** Radio máximo (km) origen del servicio ↔ chofer para ofertar. */
    maxDriverOfferDistanceKm: v.optional(v.number()),
    active: v.boolean(),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_country", ["countryCode"]),

  /**
   * Topes de oferta y comisión Hercom por departamento, provincia o distrito.
   */
  districtPricingRules: defineTable({
    countryCode: v.string(),
    department: v.string(),
    province: v.optional(v.string()),
    district: v.optional(v.string()),
    maxDriverOfferPrice: v.optional(v.number()),
    maxDriverMarkupOverBase: v.optional(v.number()),
    /**
     * Comisión Hercom sobre lo que gana el chofer (0.25 = 25%).
     * Si falta, se usa el 25% por defecto.
     */
    commissionRate: v.optional(v.number()),
    active: v.boolean(),
    updatedAt: v.number(),
    updatedBy: v.id("users"),
  }).index("by_country_department", ["countryCode", "department"]),

  /**
   * Campaña de fechas por región (Navidad, Fiestas Patrias).
   * Su porcentaje no se suma al de los primeros viajes: el viaje usa uno u otro.
   */
  promotions: defineTable({
    name: v.string(),
    festivityLabel: v.optional(v.string()),
    /** ISO 3166-1 alpha-2; registros antiguos sin campo se tratan como PE. */
    countryCode: v.optional(v.string()),
    department: v.string(),
    province: v.optional(v.string()),
    district: v.optional(v.string()),
    discountRate: v.number(),
    startsAt: v.number(),
    endsAt: v.number(),
    active: v.boolean(),
    createdAt: v.number(),
    createdBy: v.id("users"),
  })
    .index("by_active", ["active"])
    .index("by_country", ["countryCode"])
    .index("by_department", ["department"]),

  /**
   * Ubicación en vivo + rastro del chofer para «compartir viaje».
   * Un documento por servicio; el shareToken permite ver sin ser el cliente.
   */
  serviceTracking: defineTable({
    serviceId: v.id("services"),
    shareToken: v.string(),
    lat: v.optional(v.number()),
    lng: v.optional(v.number()),
    heading: v.optional(v.number()),
    speed: v.optional(v.number()),
    updatedAt: v.optional(v.number()),
    trail: v.array(
      v.object({
        lat: v.number(),
        lng: v.number(),
        t: v.number(),
      }),
    ),
    /** Tras finalizar: no recortar trail ni aceptar más GPS. */
    trailFrozen: v.optional(v.boolean()),
    createdAt: v.number(),
  })
    .index("by_service", ["serviceId"])
    .index("by_share_token", ["shareToken"]),

  /**
   * Ruta GPS completa del servicio (sin tope en vivo). Al finalizar se conserva
   * 90 días y se exporta GeoJSON a File Storage.
   */
  serviceRouteArchives: defineTable({
    serviceId: v.id("services"),
    status: v.union(v.literal("recording"), v.literal("finalized")),
    trail: v.array(
      v.object({
        lat: v.number(),
        lng: v.number(),
        t: v.number(),
      }),
    ),
    archivedAt: v.optional(v.number()),
    expiresAt: v.optional(v.number()),
    geoJsonStorageId: v.optional(v.id("_storage")),
    createdAt: v.number(),
  })
    .index("by_service", ["serviceId"])
    .index("by_expires_at", ["expiresAt"]),

  /**
   * Hilo de mensajería interna entre un usuario de la app y operaciones.
   * Un documento por usuario.
   */
  supportThreads: defineTable({
    userId: v.id("users"),
    lastMessageAt: v.number(),
    lastMessagePreview: v.string(),
    unreadForAdmin: v.number(),
    unreadForUser: v.number(),
    status: v.union(v.literal("open"), v.literal("closed")),
    createdAt: v.number(),
  })
    .index("by_user", ["userId"])
    .index("by_last_message", ["lastMessageAt"]),

  /**
   * Mensajes del hilo de soporte.
   */
  supportMessages: defineTable({
    threadId: v.id("supportThreads"),
    authorId: v.id("users"),
    authorRole: v.union(v.literal("user"), v.literal("staff")),
    body: v.string(),
    createdAt: v.number(),
  }).index("by_thread", ["threadId", "createdAt"]),

  /**
   * Chat del viaje entre el cliente y el chofer asignado.
   */
  serviceMessages: defineTable({
    serviceId: v.id("services"),
    authorId: v.id("users"),
    authorRole: v.union(v.literal("client"), v.literal("driver")),
    body: v.string(),
    createdAt: v.number(),
  }).index("by_service", ["serviceId", "createdAt"]),

  /**
   * Llamada por internet entre cliente y chofer, solo hasta el recojo.
   * No guarda audio.
   */
  serviceCalls: defineTable({
    serviceId: v.id("services"),
    callerUserId: v.id("users"),
    calleeUserId: v.id("users"),
    callerRole: v.union(v.literal("client"), v.literal("driver")),
    status: v.union(
      v.literal("ringing"),
      v.literal("active"),
      v.literal("ended"),
    ),
    createdAt: v.number(),
    answeredAt: v.optional(v.number()),
    endedAt: v.optional(v.number()),
    endReason: v.optional(
      v.union(
        v.literal("hangup"),
        v.literal("rejected"),
        v.literal("missed"),
        v.literal("trip_started"),
        v.literal("cancelled"),
      ),
    ),
  })
    .index("by_service", ["serviceId"])
    .index("by_status", ["status"])
    .index("by_callee_status", ["calleeUserId", "status"])
    .index("by_caller_status", ["callerUserId", "status"]),

  /** Oferta, respuesta e ICE de la llamada. Se borra al colgar. */
  serviceCallSignals: defineTable({
    callId: v.id("serviceCalls"),
    fromUserId: v.id("users"),
    kind: v.union(v.literal("offer"), v.literal("answer"), v.literal("ice")),
    payload: v.string(),
    createdAt: v.number(),
  }).index("by_call", ["callId", "createdAt"]),

  /**
   * Crashes y errores de la app móvil. Identifican al usuario y al
   * dispositivo para diagnosticar cierres (p. ej. franja de estado).
   */
  appErrorReports: defineTable({
    userId: v.optional(v.id("users")),
    userName: v.optional(v.string()),
    userEmail: v.optional(v.string()),
    userPhone: v.optional(v.string()),
    userDni: v.optional(v.string()),
    userRole: v.optional(v.string()),
    deviceId: v.string(),
    kind: v.union(
      v.literal("js_error"),
      v.literal("boundary"),
      v.literal("native_suspect"),
    ),
    message: v.string(),
    stack: v.optional(v.string()),
    screen: v.optional(v.string()),
    platform: v.optional(v.string()),
    deviceBrand: v.optional(v.string()),
    deviceModel: v.optional(v.string()),
    osVersion: v.optional(v.string()),
    appVersion: v.optional(v.string()),
    extra: v.optional(v.string()),
    createdAt: v.number(),
  })
    .index("by_createdAt", ["createdAt"])
    .index("by_user", ["userId", "createdAt"])
    .index("by_device", ["deviceId", "createdAt"]),

  corporateQuotes: defineTable({
    companyName: v.string(),
    contactName: v.string(),
    ruc: v.optional(v.string()),
    /** DNI de 8 dígitos cuando pide una persona, no una empresa. */
    dni: v.optional(v.string()),
    email: v.string(),
    phone: v.string(),
    city: v.optional(v.string()),
    originDepartment: v.optional(v.string()),
    originProvince: v.optional(v.string()),
    originDistrict: v.optional(v.string()),
    destinationDepartment: v.optional(v.string()),
    destinationProvince: v.optional(v.string()),
    destinationDistrict: v.optional(v.string()),
    serviceStart: v.optional(v.string()),
    serviceEnd: v.optional(v.string()),
    driverCount: v.optional(v.number()),
    serviceHours: v.optional(v.number()),
    source: v.optional(v.union(v.literal("web"), v.literal("manual"))),
    createdByUserId: v.optional(v.id("users")),
    detail: v.string(),
    createdAt: v.number(),
    emailSent: v.boolean(),
    quoteAmount: v.optional(v.number()),
    driverProfiles: v.optional(
      v.array(
        v.union(
          v.literal("premium"),
          v.literal("corporativo"),
          v.literal("seguro"),
          v.literal("flota"),
        ),
      ),
    ),
    quoteDescription: v.optional(v.string()),
    quotedAt: v.optional(v.number()),
    quoteOfferEmailSent: v.optional(v.boolean()),
    /** Borrador → Enviada; si el cliente pide cambios: En revisión → Reenviada. */
    quoteStatus: v.optional(
      v.union(
        v.literal("draft"),
        v.literal("sent"),
        v.literal("revising"),
        v.literal("resent"),
      ),
    ),
    quoteSends: v.optional(
      v.array(
        v.object({
          sentAt: v.number(),
          quoteAmount: v.number(),
          resend: v.boolean(),
          ok: v.boolean(),
        }),
      ),
    ),
  }).index("by_createdAt", ["createdAt"]),

  /**
   * Errores del panel interno. La consola del navegador + Convex Logs
   * también los muestran; esta tabla los deja persistidos.
   */
  adminLogs: defineTable({
    actorId: v.optional(v.id("users")),
    action: v.string(),
    level: v.union(v.literal("info"), v.literal("error")),
    message: v.string(),
    detail: v.optional(v.string()),
    createdAt: v.number(),
  }).index("by_createdAt", ["createdAt"]),

  /**
   * Código OAuth de un solo uso para que Expo Go complete Google
   * aunque Chrome no vuelva a abrir la app.
   */
  oauthHandoffs: defineTable({
    nonce: v.string(),
    code: v.string(),
    expirationTime: v.number(),
  }).index("by_nonce", ["nonce"]),
});
