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
  findAdminZone,
  type AdminZoneKey,
} from "./data/limaZones";
import { listDistrictsForProvince } from "./data/peruLocations";

const MIN_PASSWORD_LENGTH = 8;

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
  if (d === CALLAO_DEPARTMENT && p === CALLAO_PROVINCE && dist !== "") {
    if (CALLAO_ZONE.districts.includes(dist)) {
      return CALLAO_ZONE.label;
    }
  }
  if (d === LIMA_DEPARTMENT && p === LIMA_PROVINCE && dist !== "") {
    return limaZoneOf(dist);
  }
  return null;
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

async function ensurePasswordUser(
  ctx: MutationCtx,
  email: string,
  name: string,
  password: string,
): Promise<Doc<"users">> {
  const existing = await ctx.db
    .query("users")
    .withIndex("email", (q) => q.eq("email", email))
    .unique();
  if (existing !== null) {
    if (existing.role === "superadmin" || existing.role === "driver") {
      throw new Error(`${email} ya existe con rol ${existing.role}; no se toca.`);
    }
    if (existing.role !== "admin" || existing.name !== name) {
      await ctx.db.patch(existing._id, { role: "admin", name });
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
        profile: { email, name, role: "admin" as const },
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
    profile: { email, name, role: "admin" as const },
  });
  const created = await ctx.db
    .query("users")
    .withIndex("email", (q) => q.eq("email", email))
    .unique();
  if (created === null) {
    throw new Error(`No se pudo crear la cuenta ${email}.`);
  }
  if (created.role !== "admin") {
    await ctx.db.patch(created._id, { role: "admin", name });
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

async function assignAdminZone(
  ctx: MutationCtx,
  zoneKey: AdminZoneKey,
  email: string,
  password: string,
): Promise<{
  zone: string;
  email: string;
  districts: number;
  userId: string;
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
  const user = await ensurePasswordUser(
    ctx,
    normalizedEmail,
    `Admin ${zone.label}`,
    password,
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
  };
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
