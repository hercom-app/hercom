import { v } from "convex/values";
import { query } from "./_generated/server";
import { requireUser } from "./lib/auth";
import { normalizeCountryCode } from "./data/countryCatalog";
import {
  adminZonesForRegion,
  isDriverRegistrationRegion,
  isOperationalRegion,
  listDriverRegistrationDepartments,
  listDriverRegistrationProvinces,
  listOperationalDepartments,
  listOperationalProvinces,
} from "./data/limaZones";
import {
  getCountryGeoConfig,
  listLevel1ForCountry,
  listLevel2ForCountry,
  listLevel3ForCountry,
  listSupportedCountries,
} from "./lib/regionFilters";

const countryCodeArg = v.optional(v.string());

export const listCountries = query({
  args: {},
  handler: async (ctx) => {
    await requireUser(ctx);
    return listSupportedCountries();
  },
});

export const getCountryConfig = query({
  args: {
    countryCode: countryCodeArg,
  },
  handler: async (ctx, args) => {
    await requireUser(ctx);
    return getCountryGeoConfig(normalizeCountryCode(args.countryCode));
  },
});

/** Nivel 1 (Perú: departamento). */
export const listLevel1 = query({
  args: {
    countryCode: countryCodeArg,
  },
  handler: async (ctx, args) => {
    await requireUser(ctx);
    const countryCode = normalizeCountryCode(args.countryCode);
    if (countryCode === "PE") {
      return listOperationalDepartments();
    }
    return listLevel1ForCountry(countryCode);
  },
});

/** Nivel 2 (Perú: provincia). */
export const listLevel2 = query({
  args: {
    countryCode: countryCodeArg,
    level1: v.string(),
  },
  handler: async (ctx, args) => {
    await requireUser(ctx);
    const countryCode = normalizeCountryCode(args.countryCode);
    if (countryCode === "PE") {
      return listOperationalProvinces(args.level1);
    }
    return listLevel2ForCountry(countryCode, args.level1);
  },
});

/** Nivel 3 (Perú: distrito). */
export const listLevel3 = query({
  args: {
    countryCode: countryCodeArg,
    level1: v.string(),
    level2: v.string(),
  },
  handler: async (ctx, args) => {
    await requireUser(ctx);
    const countryCode = normalizeCountryCode(args.countryCode);
    if (countryCode === "PE") {
      if (!isOperationalRegion(args.level1, args.level2)) {
        return [];
      }
      return adminZonesForRegion(args.level1, args.level2).flatMap(
        (zone) => [...zone.districts],
      );
    }
    return listLevel3ForCountry(countryCode, args.level1, args.level2);
  },
});

/** Inscripción chofer: solo departamentos con presencia (p. ej. Lima). */
export const listDriverRegistrationLevel1 = query({
  args: {},
  handler: async (ctx) => {
    await requireUser(ctx);
    return listDriverRegistrationDepartments();
  },
});

export const listDriverRegistrationLevel2 = query({
  args: { level1: v.string() },
  handler: async (ctx, args) => {
    await requireUser(ctx);
    return listDriverRegistrationProvinces(args.level1);
  },
});

export const listDriverRegistrationLevel3 = query({
  args: { level1: v.string(), level2: v.string() },
  handler: async (ctx, args) => {
    await requireUser(ctx);
    if (!isDriverRegistrationRegion(args.level1, args.level2)) {
      return [];
    }
    return adminZonesForRegion(args.level1, args.level2).flatMap(
      (zone) => [...zone.districts],
    );
  },
});
