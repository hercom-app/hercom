import { v } from "convex/values";
import { createAccount, modifyAccountCredentials } from "@convex-dev/auth/server";
import type { Doc } from "./_generated/dataModel";
import type { MutationCtx } from "./_generated/server";
import { internalMutation, internalQuery } from "./_generated/server";
import {
  ADMIN_ZONES,
  CALLAO_DEPARTMENT,
  CALLAO_PROVINCE,
  CALLAO_ZONE,
  LIMA_DEPARTMENT,
  LIMA_PROVINCE,
  LIMA_ZONES,
  adminZoneScopes,
  adminZoneLabelForDistrict,
  findAdminZone,
  type AdminZoneKey,
} from "./data/limaZones";
import { listDistrictsForProvince } from "./data/peruLocations";
import { listDistrictScopes } from "./lib/adminAccess";

const MIN_PASSWORD_LENGTH = 8;

const LIMA_SINGLE_OPS_EMAIL = "lima@hercom.com";
const LIMA_SINGLE_OPS_NAME = "Admin operativo";

/** Distritos que el catálogo de inscripción ofrece y que ninguna zona cubre (o al revés). */
function catalogCoverage() {
  const catalog = listDistrictsForProvince(LIMA_DEPARTMENT, LIMA_PROVINCE);
  const zoned = new Map<string, string>();
  const duplicated: string[] = [];
  for (const zone of LIMA_ZONES) {
    for (const district of zone.districts) {
      if (zoned.has(district)) {
        duplicated.push(district);
      }
      zoned.set(district, zone.label);
    }
  }
  return {
    catalogCount: catalog.length,
    zonedCount: zoned.size,
    inCatalogNotInZones: catalog.filter((district) => !zoned.has(district)),
    inZonesNotInCatalog: [...zoned.keys()].filter(
      (district) => !catalog.includes(district),
    ),
    duplicated,
    zoneOfLimaDistrict: (district: string) => zoned.get(district) ?? null,
  };
}

function zoneLabelForRegion(
  department: string | undefined,
  province: string | undefined,
  district: string | undefined,
  limaZoneOf: (district: string) => string | null,
): string | null {
  const d = department?.trim() ?? "";
  const p = province?.trim() ?? "";
  const dist = district?.trim() ?? "";
  if (d === "" || p === "" || dist === "") {
    return null;
  }
  return (
    adminZoneLabelForDistrict(d, p, dist) ??
    (d === LIMA_DEPARTMENT && p === LIMA_PROVINCE ? limaZoneOf(dist) : null)
  );
}

/**
 * Reporte de cobertura: cuántos choferes, solicitudes y servicios hay por distrito
 * de Lima y cuáles quedan fuera de las 4 zonas.
 *
 *   npx convex run zoneAdmins:coverageReport --prod
 */
export const coverageReport = internalQuery({
  args: {},
  handler: async (ctx) => {
    const coverage = catalogCoverage();
    const bucket = () => ({ drivers: 0, applications: 0, services: 0 });
    const byDistrict = new Map<string, ReturnType<typeof bucket>>();
    const outside = new Map<string, ReturnType<typeof bucket>>();
    const touch = (
      department: string | undefined,
      province: string | undefined,
      district: string | undefined,
      kind: "drivers" | "applications" | "services",
    ) => {
      const place = `${department ?? "(sin dpto)"} · ${province ?? "(sin prov)"} · ${district ?? "(sin distrito)"}`;
      const zoneLabel = zoneLabelForRegion(
        department,
        province,
        district,
        coverage.zoneOfLimaDistrict,
      );
      const inZone = zoneLabel !== null;
      const target = inZone ? byDistrict : outside;
      const key =
        inZone && department !== undefined && province !== undefined && district !== undefined
          ? `${department}|${province}|${district}`
          : place;
      const row = target.get(key) ?? bucket();
      row[kind] += 1;
      target.set(key, row);
    };

    for (const driver of await ctx.db.query("drivers").collect()) {
      touch(driver.department, driver.province, driver.district, "drivers");
    }
    for (const application of await ctx.db.query("driverApplications").collect()) {
      touch(
        application.department,
        application.province,
        application.district,
        "applications",
      );
    }
    for (const service of await ctx.db.query("services").collect()) {
      touch(
        service.origin.department,
        service.origin.province,
        service.origin.district,
        "services",
      );
    }

    return {
      catalog: {
        districtsInCatalog: coverage.catalogCount,
        districtsInZones: coverage.zonedCount,
        inCatalogNotInZones: coverage.inCatalogNotInZones,
        inZonesNotInCatalog: coverage.inZonesNotInCatalog,
        duplicatedInZones: coverage.duplicated,
      },
      zones: ADMIN_ZONES.map((zone) => ({
        zone: zone.label,
        districts: zone.districts.length,
      })),
      // Arreglos y no objetos: los nombres con tildes no son claves válidas en Convex.
      dataInsideZones: [...byDistrict.entries()].map(([key, counts]) => {
        const [department, province, district] = key.split("|");
        return {
          department,
          province,
          district,
          zone: zoneLabelForRegion(
            department,
            province,
            district,
            coverage.zoneOfLimaDistrict,
          ),
          ...counts,
        };
      }),
      dataOutsideZones: [...outside.entries()].map(([place, counts]) => ({
        place,
        ...counts,
      })),
    };
  },
});

/**
 * "Lima" (Cercado) pasa a llamarse "Cercado de Lima" en el catálogo.
 * Renombra los datos ya guardados para que el filtro por zona los siga encontrando.
 *
 *   npx convex run zoneAdmins:renameCercadoDistrict --prod
 */
export const renameCercadoDistrict = internalMutation({
  args: {},
  handler: async (ctx) => {
    const OLD = "Lima";
    const NEW = "Cercado de Lima";
    const result: Record<string, number> = {};
    const bump = (table: string) => {
      result[table] = (result[table] ?? 0) + 1;
    };

    for (const driver of await ctx.db.query("drivers").collect()) {
      if (
        driver.department === LIMA_DEPARTMENT &&
        driver.province === LIMA_PROVINCE &&
        driver.district === OLD
      ) {
        await ctx.db.patch(driver._id, { district: NEW });
        bump("drivers");
      }
    }
    for (const application of await ctx.db.query("driverApplications").collect()) {
      if (
        application.department === LIMA_DEPARTMENT &&
        application.province === LIMA_PROVINCE &&
        application.district === OLD
      ) {
        await ctx.db.patch(application._id, { district: NEW });
        bump("driverApplications");
      }
    }
    for (const service of await ctx.db.query("services").collect()) {
      const fixLocation = <T extends { department?: string; province?: string; district?: string }>(
        location: T,
      ): T =>
        location.department === LIMA_DEPARTMENT &&
        location.province === LIMA_PROVINCE &&
        location.district === OLD
          ? { ...location, district: NEW }
          : location;
      const origin = fixLocation(service.origin);
      const destination = fixLocation(service.destination);
      if (origin !== service.origin || destination !== service.destination) {
        await ctx.db.patch(service._id, { origin, destination });
        bump("services");
      }
    }
    for (const scope of await ctx.db.query("adminDistrictScopes").collect()) {
      if (
        scope.department === LIMA_DEPARTMENT &&
        scope.province === LIMA_PROVINCE &&
        scope.district === OLD
      ) {
        await ctx.db.patch(scope._id, { district: NEW });
        bump("adminDistrictScopes");
      }
    }
    for (const rule of await ctx.db.query("districtPricingRules").collect()) {
      if (
        rule.department === LIMA_DEPARTMENT &&
        rule.province === LIMA_PROVINCE &&
        rule.district === OLD
      ) {
        await ctx.db.patch(rule._id, { district: NEW });
        bump("districtPricingRules");
      }
    }
    for (const promotion of await ctx.db.query("promotions").collect()) {
      if (
        promotion.department === LIMA_DEPARTMENT &&
        promotion.province === LIMA_PROVINCE &&
        promotion.district === OLD
      ) {
        await ctx.db.patch(promotion._id, { district: NEW });
        bump("promotions");
      }
    }
    return result;
  },
});

type StaffZoneRole = "admin" | "hr";

async function ensurePasswordUser(
  ctx: MutationCtx,
  email: string,
  name: string,
  password: string,
  role: StaffZoneRole,
): Promise<Doc<"users">> {
  const existing = await ctx.db
    .query("users")
    .withIndex("email", (q) => q.eq("email", email))
    .unique();
  if (existing !== null) {
    if (existing.role === "superadmin" || existing.role === "driver") {
      throw new Error(`${email} ya existe con rol ${existing.role}; no se toca.`);
    }
    if (existing.role !== role || existing.name !== name) {
      await ctx.db.patch(existing._id, { role, name });
    }
    const account = await ctx.db
      .query("authAccounts")
      .withIndex("providerAndAccountId", (q) =>
        q.eq("provider", "password").eq("providerAccountId", email),
      )
      .unique();
    if (account === null) {
      await createAccount(ctx as never, {
        provider: "password",
        account: { id: email, secret: password },
        profile: { email, name, role },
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
    throw new Error(`No se pudo crear la cuenta ${email}.`);
  }
  if (created.role !== role) {
    await ctx.db.patch(created._id, { role, name });
  }
  return created;
}

const adminZoneKeyValidator = v.union(
  v.literal("norte"),
  v.literal("sur"),
  v.literal("este"),
  v.literal("centro_oeste"),
  v.literal("callao"),
);

async function assignStaffZone(
  ctx: MutationCtx,
  zoneKey: AdminZoneKey,
  email: string,
  password: string,
  staffRole: StaffZoneRole,
): Promise<{
  zone: string;
  email: string;
  districts: number;
  userId: string;
  role: StaffZoneRole;
}> {
  const zone = findAdminZone(zoneKey);
  if (zone === undefined) {
    throw new Error(`Zona desconocida: ${zoneKey}`);
  }
  const normalizedEmail = email.trim().toLowerCase();
  if (!normalizedEmail.includes("@")) {
    throw new Error(`Correo inválido: ${email}`);
  }
  if (password.length < MIN_PASSWORD_LENGTH) {
    throw new Error(
      `La clave de ${normalizedEmail} debe tener al menos ${MIN_PASSWORD_LENGTH} caracteres.`,
    );
  }
  const namePrefix = staffRole === "hr" ? "RR.HH." : "Admin";
  const user = await ensurePasswordUser(
    ctx,
    normalizedEmail,
    `${namePrefix} ${zone.label}`,
    password,
    staffRole,
  );

  const existingScopes = await ctx.db
    .query("adminDistrictScopes")
    .withIndex("by_user", (q) => q.eq("userId", user._id))
    .collect();
  for (const row of existingScopes) {
    await ctx.db.delete(row._id);
  }
  for (const scope of adminZoneScopes(zone)) {
    await ctx.db.insert("adminDistrictScopes", { userId: user._id, ...scope });
  }
  return {
    zone: zone.label,
    email: normalizedEmail,
    districts: zone.districts.length,
    userId: user._id,
    role: staffRole,
  };
}

async function assignAdminZone(
  ctx: MutationCtx,
  zoneKey: AdminZoneKey,
  email: string,
  password: string,
) {
  return await assignStaffZone(ctx, zoneKey, email, password, "admin");
}

/**
 * Crea (o reasigna) admins de zona (Lima + Callao). La clave no se guarda en el repo.
 *
 *   npx convex run zoneAdmins:ensureLimaZoneAdmins --prod '{"admins":[{"zone":"norte","email":"...","password":"..."}, ...]}'
 */
export const ensureLimaZoneAdmins = internalMutation({
  args: {
    admins: v.array(
      v.object({
        zone: adminZoneKeyValidator,
        email: v.string(),
        password: v.string(),
      }),
    ),
  },
  handler: async (ctx, args) => {
    const out = [];
    for (const item of args.admins) {
      out.push(
        await assignAdminZone(ctx, item.zone, item.email, item.password),
      );
    }
    return out;
  },
});

/** Correos oficiales de los 5 admins operativos (Lima × 4 + Callao). */
const HERCOM_ZONE_ADMIN_EMAILS: Record<AdminZoneKey, string> = {
  norte: "lima.norte@hercom.com",
  sur: "lima.sur@hercom.com",
  este: "lima.este@hercom.com",
  centro_oeste: "lima.centro@hercom.com",
  callao: "callao@hercom.com",
};

/**
 * Asegura los 5 admins de zona con los correos Hercom y la misma clave para todos.
 *
 *   npx convex run zoneAdmins:ensureHercomZoneAdmins --prod '{"password":"..."}'
 */
export const ensureHercomZoneAdmins = internalMutation({
  args: { password: v.string() },
  handler: async (ctx, args) => {
    const out = [];
    for (const zoneKey of Object.keys(HERCOM_ZONE_ADMIN_EMAILS) as AdminZoneKey[]) {
      out.push(
        await assignAdminZone(
          ctx,
          zoneKey,
          HERCOM_ZONE_ADMIN_EMAILS[zoneKey],
          args.password,
        ),
      );
    }
    return out;
  },
});

/** Correos oficiales de RR.HH. por zona (misma cobertura que los admins operativos). */
const HERCOM_ZONE_HR_EMAILS: Record<AdminZoneKey, string> = {
  norte: "rrhh.lima.norte@hercom.com",
  sur: "rrhh.lima.sur@hercom.com",
  este: "rrhh.lima.este@hercom.com",
  centro_oeste: "rrhh.lima.centro@hercom.com",
  callao: "rrhh.callao@hercom.com",
};

/**
 * Asegura 5 cuentas RR.HH. (una por zona) con los correos Hercom y la misma clave.
 *
 *   npx convex run zoneAdmins:ensureHercomZoneHrUsers --prod '{"password":"..."}'
 */
export const ensureHercomZoneHrUsers = internalMutation({
  args: { password: v.string() },
  handler: async (ctx, args) => {
    const out = [];
    for (const zoneKey of Object.keys(HERCOM_ZONE_HR_EMAILS) as AdminZoneKey[]) {
      out.push(
        await assignStaffZone(
          ctx,
          zoneKey,
          HERCOM_ZONE_HR_EMAILS[zoneKey],
          args.password,
          "hr",
        ),
      );
    }
    return out;
  },
});

async function deleteAuthForUser(
  ctx: MutationCtx,
  userId: Doc<"users">["_id"],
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

async function deleteStaffUserByEmail(
  ctx: MutationCtx,
  email: string,
): Promise<{ email: string; deleted: boolean; role?: string }> {
  const normalized = email.trim().toLowerCase();
  const user = await ctx.db
    .query("users")
    .withIndex("email", (q) => q.eq("email", normalized))
    .unique();
  if (user === null) {
    return { email: normalized, deleted: false };
  }
  const scopes = await listDistrictScopes(ctx, user._id);
  for (const row of scopes) {
    await ctx.db.delete(row._id);
  }
  await deleteAuthForUser(ctx, user._id, user.email, user.phone);
  const role = user.role;
  await ctx.db.delete(user._id);
  return { email: normalized, deleted: true, role };
}

async function ensureSingleOperationalAdmin(ctx: MutationCtx) {
  const user = await ctx.db
    .query("users")
    .withIndex("email", (q) => q.eq("email", LIMA_SINGLE_OPS_EMAIL))
    .unique();
  if (user === null) {
    throw new Error(
      `No existe ${LIMA_SINGLE_OPS_EMAIL}. Ejecuta seed:ensureLimaProvinceAdmin y vuelve a correr este comando.`,
    );
  }
  if (user.role === "superadmin") {
    throw new Error(`${LIMA_SINGLE_OPS_EMAIL} es superadmin; no se modifica.`);
  }
  if (user.role !== "admin" || user.name !== LIMA_SINGLE_OPS_NAME) {
    await ctx.db.patch(user._id, { role: "admin", name: LIMA_SINGLE_OPS_NAME });
  }
  const scopes = await listDistrictScopes(ctx, user._id);
  for (const row of scopes) {
    await ctx.db.delete(row._id);
  }
  return {
    email: LIMA_SINGLE_OPS_EMAIL,
    userId: user._id,
    name: LIMA_SINGLE_OPS_NAME,
    access: "operativo sin límite de distrito (único admin)",
  };
}

/**
 * Elimina los 5 admins por zona y deja solo `lima@hercom.com` como admin operativo.
 *
 *   npx convex run zoneAdmins:removeHercomZoneAdmins --prod
 */
export const removeHercomZoneAdmins = internalMutation({
  args: {},
  handler: async (ctx) => {
    const removed = [];
    for (const email of Object.values(HERCOM_ZONE_ADMIN_EMAILS)) {
      removed.push(await deleteStaffUserByEmail(ctx, email));
    }
    const singleAdmin = await ensureSingleOperationalAdmin(ctx);
    return { removed, singleAdmin };
  },
});
