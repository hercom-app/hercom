import { v } from "convex/values";
import { internalMutation, mutation, query } from "./_generated/server";
import type { Doc, Id } from "./_generated/dataModel";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import { normalizeCountryCode } from "./data/countryCatalog";
import { driverApplicationStatusValidator, sexValidator } from "./schema";
import { getCurrentUser, requireStaff, requireStaffForRegion, requireUser } from "./lib/auth";
import { assertDniAvailable } from "./lib/identity";
import {
  canBrowseAllDriverRecords,
  getAccessContext,
  isHrRole,
  originMatchesDistrictScopes,
} from "./lib/adminAccess";
import { ensureWallet } from "./driverWallets";
import { requireAdultBirthDate, getDriverApprovalAgeBlock } from "./lib/age";
import {
  formatPeruPersonFullName,
  normalizePersonNamePart,
} from "./lib/personName";
import {
  formatDriverApplicationStatus,
  formatDriverStatus,
} from "./lib/statusLabels";
import { isDriverRegistrationRegion } from "./data/limaZones";

/** URL temporal para subir archivos (fotos brevete, CUL PDF). */
export const generateUploadUrl = mutation({
  args: {},
  handler: async (ctx) => {
    await requireUser(ctx);
    return await ctx.storage.generateUploadUrl();
  },
});

async function withApplicationDocuments(
  ctx: QueryCtx,
  application: Doc<"driverApplications">,
) {
  const licensePhotoUrls = (
    await Promise.all(
      application.licensePhotoIds.map((storageId) =>
        ctx.storage.getUrl(storageId),
      ),
    )
  ).filter((url): url is string => url !== null);

  const culPdfUrl = await ctx.storage.getUrl(application.culPdfId);
  const licensePdfUrl =
    application.licensePdfId !== undefined
      ? await ctx.storage.getUrl(application.licensePdfId)
      : null;
  const conductorRecordPdfUrl =
    application.conductorRecordPdfId !== undefined
      ? await ctx.storage.getUrl(application.conductorRecordPdfId)
      : null;

  return {
    ...application,
    fullName:
      `${application.firstLastName} ${application.secondLastName} ${application.firstName}`.trim(),
    licensePhotoUrls,
    licensePdfUrl,
    culPdfUrl,
    conductorRecordPdfUrl,
  };
}

/** Solicitud de registro del usuario autenticado, con URLs de documentos. */
export const getMyApplication = query({
  args: {},
  handler: async (ctx) => {
    const user = await getCurrentUser(ctx);
    if (user === null) {
      return null;
    }
    const application = await ctx.db
      .query("driverApplications")
      .withIndex("by_user", (q) => q.eq("userId", user._id))
      .order("desc")
      .first();
    if (application === null) {
      return null;
    }
    return await withApplicationDocuments(ctx, application);
  },
});

function validateOperatingRegion(args: {
  countryCode: string;
  department: string;
  province: string;
  district: string;
}) {
  const countryCode = normalizeCountryCode(args.countryCode);
  const department = args.department.trim();
  const province = args.province.trim();
  const district = args.district.trim();
  if (department === "") {
    throw new Error("Selecciona tu departamento (nivel 1).");
  }
  if (province === "") {
    throw new Error("Selecciona tu provincia (nivel 2).");
  }
  if (district === "") {
    throw new Error("Selecciona tu distrito (nivel 3).");
  }
  if (!isDriverRegistrationRegion(department, province)) {
    throw new Error(
      "Por ahora solo aceptamos inscripciones en Lima · Lima (área de operación).",
    );
  }
  return { countryCode, department, province, district };
}

/** Envía solicitud de registro como chofer (queda pendiente de validación admin). */
export const submit = mutation({
  args: {
    dni: v.string(),
    firstName: v.string(),
    firstLastName: v.string(),
    secondLastName: v.string(),
    sex: sexValidator,
    birthDate: v.string(),
    licenseNumber: v.string(),
    licenseCategory: v.string(),
    drivingExperienceYears: v.optional(v.number()),
    licenseFormat: v.optional(
      v.union(v.literal("physical"), v.literal("digital")),
    ),
    licensePhotoIds: v.array(v.id("_storage")),
    licensePdfId: v.optional(v.id("_storage")),
    vehicleBodyType: v.union(v.literal("auto"), v.literal("camioneta")),
    culPdfId: v.id("_storage"),
    conductorRecordPdfId: v.id("_storage"),
    countryCode: v.string(),
    department: v.string(),
    province: v.string(),
    district: v.string(),
    personalDataConsent: v.literal(true),
    personalDataConsentText: v.string(),
    reniecManualEntry: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const region = validateOperatingRegion(args);

    const existingDriver = await ctx.db
      .query("drivers")
      .withIndex("by_user", (q) => q.eq("userId", user._id))
      .unique();
    if (existingDriver !== null) {
      const existingApp = await ctx.db
        .query("driverApplications")
        .withIndex("by_user", (q) => q.eq("userId", user._id))
        .order("desc")
        .first();
      console.log("driverApplications.submit: ya es chofer, no reenviar", {
        userId: user._id,
        applicationId: existingApp?._id,
      });
      return existingApp?._id ?? null;
    }

    const pending = await ctx.db
      .query("driverApplications")
      .withIndex("by_user", (q) => q.eq("userId", user._id))
      .filter((q) => q.eq(q.field("status"), "pending"))
      .first();
    if (pending !== null) {
      console.log("driverApplications.submit: solicitud ya en revisión", {
        userId: user._id,
        applicationId: pending._id,
      });
      return pending._id;
    }

    const dni = args.dni.trim();
    if (!/^\d{8}$/.test(dni)) {
      throw new Error("DNI inválido.");
    }
    const drivingExperienceYears = Math.floor(args.drivingExperienceYears ?? 0);
    if (
      args.drivingExperienceYears !== undefined &&
      (!Number.isFinite(drivingExperienceYears) ||
        drivingExperienceYears < 0 ||
        drivingExperienceYears > 60)
    ) {
      throw new Error("Indica tus años de experiencia manejando (0–60).");
    }
    const licenseFormat = args.licenseFormat ?? "physical";
    if (licenseFormat === "digital") {
      const hasDigitalFile =
        args.licensePdfId !== undefined || args.licensePhotoIds.length >= 2;
      if (!hasDigitalFile) {
        throw new Error(
          "Sube el brevete digital (PDF o imagen) y la selfie con el documento.",
        );
      }
      if (args.licensePhotoIds.length < 1) {
        throw new Error("Sube la selfie sosteniendo el brevete impreso.");
      }
    } else if (args.licensePhotoIds.length < 3) {
      throw new Error(
        "Sube las 3 fotos del brevete físico: anverso, reverso y selfie con el documento.",
      );
    }

    await assertDniAvailable(ctx, dni, user._id);

    const firstName = normalizePersonNamePart(args.firstName);
    const firstLastName = normalizePersonNamePart(args.firstLastName);
    const secondLastName = normalizePersonNamePart(args.secondLastName);
    const birthDate = requireAdultBirthDate(args.birthDate);
    const fullName = formatPeruPersonFullName({
      firstLastName,
      secondLastName,
      firstName,
    });

    await ctx.db.patch(user._id, {
      dni,
      firstName,
      firstLastName,
      secondLastName,
      name: fullName,
      yearsDrivingExperience: drivingExperienceYears,
    });

    const consentText = args.personalDataConsentText.trim();
    if (consentText.length < 20) {
      throw new Error(
        "Debes firmar digitalmente la autorización de datos personales.",
      );
    }

    return await ctx.db.insert("driverApplications", {
      userId: user._id,
      dni,
      firstName,
      firstLastName,
      secondLastName,
      sex: args.sex,
      birthDate,
      licenseNumber: args.licenseNumber.trim(),
      licenseCategory: args.licenseCategory,
      drivingExperienceYears,
      licenseFormat,
      licensePhotoIds: args.licensePhotoIds,
      ...(args.licensePdfId !== undefined
        ? { licensePdfId: args.licensePdfId }
        : {}),
      vehicleBodyType: args.vehicleBodyType,
      culPdfId: args.culPdfId,
      conductorRecordPdfId: args.conductorRecordPdfId,
      countryCode: region.countryCode,
      department: region.department,
      province: region.province,
      district: region.district,
      status: "pending",
      submittedAt: Date.now(),
      personalDataConsentAt: Date.now(),
      personalDataConsentText: consentText,
      ...(args.reniecManualEntry === true
        ? { reniecManualEntry: true }
        : {}),
    });
  },
});

function optionalTrimmedField(
  value: string | undefined,
  key:
    | "firearmsLicenseNumber"
    | "additionalLanguage1"
    | "additionalLanguage2"
    | "additionalLanguage3"
    | "additionalLanguage4",
): Record<string, string> {
  if (value === undefined) {
    return {};
  }
  const trimmed = value.trim();
  if (trimmed === "") {
    return {};
  }
  return { [key]: trimmed };
}

async function createDriverFromApplication(
  ctx: MutationCtx,
  application: Doc<"driverApplications">,
): Promise<Id<"drivers">> {
  const fullName = formatPeruPersonFullName({
    firstLastName: application.firstLastName,
    secondLastName: application.secondLastName,
    firstName: application.firstName,
  });

  const driverId = await ctx.db.insert("drivers", {
    userId: application.userId,
    status: "offline",
    vehicle: {
      make: "Por completar",
      model: "Por completar",
      plate: "PENDIENTE",
      year: new Date().getFullYear(),
    },
    licenseNumber: application.licenseNumber,
    licenseExpiry: Date.now() + 365 * 24 * 60 * 60 * 1000,
    rating: 5,
    totalTrips: 0,
    fullName,
    dni: application.dni,
    ...(application.drivingExperienceYears !== undefined
      ? { yearsDrivingExperience: application.drivingExperienceYears }
      : {}),
    countryCode: application.countryCode ?? "PE",
    department: application.department ?? "",
    province: application.province ?? "",
    district: application.district ?? "",
    ...optionalTrimmedField(
      application.firearmsLicenseNumber,
      "firearmsLicenseNumber",
    ),
    ...optionalTrimmedField(
      application.additionalLanguage1,
      "additionalLanguage1",
    ),
    ...optionalTrimmedField(
      application.additionalLanguage2,
      "additionalLanguage2",
    ),
    ...optionalTrimmedField(
      application.additionalLanguage3,
      "additionalLanguage3",
    ),
    ...optionalTrimmedField(
      application.additionalLanguage4,
      "additionalLanguage4",
    ),
  });
  await ensureWallet(ctx, driverId);
  await ctx.db.patch(application.userId, {
    name: fullName,
    dni: application.dni,
    firstName: application.firstName,
    firstLastName: application.firstLastName,
    secondLastName: application.secondLastName,
    ...(application.drivingExperienceYears !== undefined
      ? { yearsDrivingExperience: application.drivingExperienceYears }
      : {}),
  });
  return driverId;
}

/** Aprueba una solicitud y crea el perfil de chofer. */
export const approve = mutation({
  args: {
    applicationId: v.id("driverApplications"),
  },
  handler: async (ctx, args) => {
    const application = await ctx.db.get(args.applicationId);
    if (application === null) {
      console.error("driverApplications.approve: solicitud no encontrada", args.applicationId);
      throw new Error("Solicitud no encontrada.");
    }
    try {
      await requireStaffForRegion(ctx, application);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      console.error("driverApplications.approve: no autorizado", {
        applicationId: args.applicationId,
        message,
      });
      throw error;
    }
    if (application.status !== "pending") {
      console.error("driverApplications.approve: estado inválido", {
        applicationId: args.applicationId,
        status: application.status,
      });
      throw new Error("Solo se pueden aprobar solicitudes pendientes.");
    }

    const ageBlock = getDriverApprovalAgeBlock(application.birthDate);
    if (ageBlock !== null) {
      throw new Error(ageBlock);
    }

    const existingDriver = await ctx.db
      .query("drivers")
      .withIndex("by_user", (q) => q.eq("userId", application.userId))
      .unique();
    if (existingDriver !== null) {
      console.error("driverApplications.approve: ya tiene perfil", {
        applicationId: args.applicationId,
        userId: application.userId,
      });
      throw new Error("Este usuario ya tiene perfil de chofer.");
    }

    const driverId = await createDriverFromApplication(ctx, application);
    await ctx.db.patch(application._id, {
      status: "approved",
      reviewedAt: Date.now(),
    });
    return { applicationId: application._id, driverId };
  },
});

/** Licencia de armas e idiomas — RR.HH. y superadmin (panel interno). */
export const updateHrProfileExtras = mutation({
  args: {
    applicationId: v.id("driverApplications"),
    firearmsLicenseNumber: v.optional(v.string()),
    additionalLanguage1: v.optional(v.string()),
    additionalLanguage2: v.optional(v.string()),
    additionalLanguage3: v.optional(v.string()),
    additionalLanguage4: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const staff = await requireStaff(ctx);
    const access = await getAccessContext(ctx, staff);
    if (!isHrRole(staff.role) && !access.isFullAdmin) {
      throw new Error(
        "No autorizado: solo RR.HH. o superadmin puede editar la ficha RR.HH.",
      );
    }

    const application = await ctx.db.get(args.applicationId);
    if (application === null) {
      throw new Error("Solicitud no encontrada.");
    }
    await requireStaffForRegion(ctx, application);

    const patch = {
      firearmsLicenseNumber: normalizeOptionalString(args.firearmsLicenseNumber),
      additionalLanguage1: normalizeOptionalString(args.additionalLanguage1),
      additionalLanguage2: normalizeOptionalString(args.additionalLanguage2),
      additionalLanguage3: normalizeOptionalString(args.additionalLanguage3),
      additionalLanguage4: normalizeOptionalString(args.additionalLanguage4),
    };
    await ctx.db.patch(application._id, patch);

    const driver = await ctx.db
      .query("drivers")
      .withIndex("by_user", (q) => q.eq("userId", application.userId))
      .unique();
    if (driver !== null) {
      await ctx.db.patch(driver._id, patch);
    }

    return application._id;
  },
});

function normalizeOptionalString(value: string | undefined): string | undefined {
  const trimmed = (value ?? "").trim();
  return trimmed === "" ? undefined : trimmed;
}

/** Rechaza una solicitud de registro. */
export const reject = mutation({
  args: {
    applicationId: v.id("driverApplications"),
    reason: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const application = await ctx.db.get(args.applicationId);
    if (application === null) {
      console.error("driverApplications.reject: solicitud no encontrada", args.applicationId);
      throw new Error("Solicitud no encontrada.");
    }
    try {
      await requireStaffForRegion(ctx, application);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      console.error("driverApplications.reject: no autorizado", {
        applicationId: args.applicationId,
        message,
      });
      throw error;
    }
    if (application.status !== "pending") {
      throw new Error("Solo se pueden rechazar solicitudes pendientes.");
    }
    await ctx.db.patch(application._id, {
      status: "rejected",
      reviewedAt: Date.now(),
    });
    return application._id;
  },
});

/** Lista solicitudes pendientes (panel admin). */
export const listPending = query({
  args: {},
  handler: async (ctx) => {
    const user = await requireStaff(ctx);
    const access = await getAccessContext(ctx, user);
    let applications = await ctx.db
      .query("driverApplications")
      .withIndex("by_status", (q) => q.eq("status", "pending"))
      .order("desc")
      .collect();
    if (!canBrowseAllDriverRecords(user, access)) {
      applications = applications.filter((application) =>
        originMatchesDistrictScopes(application, access.districtScopes),
      );
    }
    return applications;
  },
});

/**
 * Expedientes de registro de choferes para evaluación en panel admin.
 * Incluye URLs temporales de fotos del brevete, PDF del CUL y PDF del récord MTC.
 */
export const listForAdmin = query({
  args: {
    status: v.optional(driverApplicationStatusValidator),
  },
  handler: async (ctx, args) => {
    const user = await requireStaff(ctx);
    const access = await getAccessContext(ctx, user);
    let applications = await ctx.db
      .query("driverApplications")
      .order("desc")
      .collect();

    if (!canBrowseAllDriverRecords(user, access)) {
      applications = applications.filter((application) =>
        originMatchesDistrictScopes(application, access.districtScopes),
      );
    }

    if (args.status !== undefined) {
      applications = applications.filter(
        (application) => application.status === args.status,
      );
    }

    return await Promise.all(
      applications.map(async (application) => {
        const user = await ctx.db.get(application.userId);
        const driver = await ctx.db
          .query("drivers")
          .withIndex("by_user", (q) => q.eq("userId", application.userId))
          .unique();

        const licensePhotoUrls = (
          await Promise.all(
            application.licensePhotoIds.map((storageId) =>
              ctx.storage.getUrl(storageId),
            ),
          )
        ).filter((url): url is string => url !== null);

        const culPdfUrl = await ctx.storage.getUrl(application.culPdfId);
        const licensePdfUrl =
          application.licensePdfId !== undefined
            ? await ctx.storage.getUrl(application.licensePdfId)
            : null;
        const conductorRecordPdfUrl =
          application.conductorRecordPdfId !== undefined
            ? await ctx.storage.getUrl(application.conductorRecordPdfId)
            : null;

        return {
          ...application,
          fullName: formatPeruPersonFullName({
            firstLastName: application.firstLastName,
            secondLastName: application.secondLastName,
            firstName: application.firstName,
          }),
          userName: user?.name ?? null,
          userEmail: user?.email ?? null,
          userPhone: user?.phone ?? null,
          userRole: user?.role ?? null,
          driverId: driver?._id ?? null,
          driverPlate: driver?.vehicle.plate ?? null,
          driverStatus: driver?.status ?? null,
          applicationStatusLabel: formatDriverApplicationStatus(application.status),
          driverStatusLabel:
            driver !== null ? formatDriverStatus(driver.status) : null,
          licensePhotoUrls,
          licensePdfUrl,
          culPdfUrl,
          conductorRecordPdfUrl,
        };
      }),
    );
  },
});

async function findUserByEmail(
  ctx: MutationCtx,
  email: string,
): Promise<Doc<"users"> | null> {
  const trimmed = email.trim();
  const normalized = trimmed.toLowerCase();
  const byNormalized = await ctx.db
    .query("users")
    .withIndex("email", (q) => q.eq("email", normalized))
    .unique();
  if (byNormalized !== null) {
    return byNormalized;
  }
  if (trimmed !== normalized) {
    const byExact = await ctx.db
      .query("users")
      .withIndex("email", (q) => q.eq("email", trimmed))
      .unique();
    if (byExact !== null) {
      return byExact;
    }
  }
  const users = await ctx.db.query("users").collect();
  return (
    users.find((user) => (user.email ?? "").trim().toLowerCase() === normalized) ??
    null
  );
}

/**
 * Habilita modo chofer para un Gmail que ya inició sesión en la app.
 * No cambia users.role: el permiso real es una fila en `drivers`.
 *
 *   npx convex run driverApplications:grantByEmail --prod '{"email":"correo@gmail.com"}'
 */
export const grantByEmail = internalMutation({
  args: {
    email: v.string(),
  },
  handler: async (ctx, args) => {
    const user = await findUserByEmail(ctx, args.email);
    if (user === null) {
      throw new Error(
        "No hay usuario con ese correo. Tiene que haber iniciado sesión en la app al menos una vez.",
      );
    }

    const existingDriver = await ctx.db
      .query("drivers")
      .withIndex("by_user", (q) => q.eq("userId", user._id))
      .unique();
    if (existingDriver !== null) {
      await ensureWallet(ctx, existingDriver._id);
      return {
        alreadyDriver: true,
        userId: user._id,
        driverId: existingDriver._id,
        email: user.email ?? args.email,
      };
    }

    const application = await ctx.db
      .query("driverApplications")
      .withIndex("by_user", (q) => q.eq("userId", user._id))
      .order("desc")
      .first();

    if (application !== null && application.status !== "rejected") {
      const driverId = await createDriverFromApplication(ctx, application);
      if (application.status === "pending") {
        await ctx.db.patch(application._id, {
          status: "approved",
          reviewedAt: Date.now(),
        });
      }
      return {
        alreadyDriver: false,
        fromApplication: true,
        userId: user._id,
        driverId,
        applicationId: application._id,
        email: user.email ?? args.email,
      };
    }

    const driverId = await ctx.db.insert("drivers", {
      userId: user._id,
      status: "offline",
      vehicle: {
        make: "Por completar",
        model: "Por completar",
        plate: "PENDIENTE",
        year: new Date().getFullYear(),
      },
      licenseNumber: "PENDIENTE",
      licenseExpiry: Date.now() + 365 * 24 * 60 * 60 * 1000,
      rating: 5,
      totalTrips: 0,
      countryCode: "PE",
      department: "Lima",
      province: "Lima",
      district: "Miraflores",
      ...(user.name !== undefined ? { fullName: user.name } : {}),
      ...(user.dni !== undefined ? { dni: user.dni } : {}),
    });
    await ensureWallet(ctx, driverId);
    return {
      alreadyDriver: false,
      fromApplication: false,
      userId: user._id,
      driverId,
      email: user.email ?? args.email,
    };
  },
});
