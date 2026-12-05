import {
  findAdminZone,
  type AdminZoneKey,
} from "@proyecto/backend/limaZones";

export type RegionFilter = {
  countryCode: string;
  department: string;
  province: string;
  district: string;
  /** Zona operativa (Lima Norte, Callao, …). Vacío = todas las de la provincia. */
  zoneKey: AdminZoneKey | "";
};

export const DEFAULT_COUNTRY_CODE = "PE";

export const EMPTY_REGION_FILTER: RegionFilter = {
  countryCode: DEFAULT_COUNTRY_CODE,
  department: "",
  province: "",
  district: "",
  zoneKey: "",
};

/** Copia nueva para que React detecte el cambio al limpiar. */
export function clearedRegionFilter(): RegionFilter {
  return { ...EMPTY_REGION_FILTER };
}

export function formatAdminScopeLabel(scope: {
  department: string;
  province: string;
  district: string;
}): string {
  if (scope.district.trim() === "") {
    return `Toda ${scope.province} (${scope.department})`;
  }
  return `${scope.district}, ${scope.province}`;
}

export function hasRegionFilter(filter: RegionFilter): boolean {
  return filter.department !== "" || filter.zoneKey !== "";
}

/** Distrito del listado entra en la zona elegida (si hay zona y no hay distrito exacto). */
export function districtMatchesZone(
  district: string | undefined,
  filter: RegionFilter,
): boolean {
  if (filter.zoneKey === "") {
    return true;
  }
  const zone = findAdminZone(filter.zoneKey);
  if (zone === undefined) {
    return true;
  }
  const name = district?.trim() ?? "";
  if (filter.district !== "") {
    return name === filter.district;
  }
  return zone.districts.includes(name);
}

export function regionToQueryArgs(filter: RegionFilter): {
  countryCode?: string;
  department?: string;
  province?: string;
  district?: string;
} {
  return {
    ...(filter.countryCode !== "" ? { countryCode: filter.countryCode } : {}),
    ...(filter.department !== "" ? { department: filter.department } : {}),
    ...(filter.province !== "" ? { province: filter.province } : {}),
    ...(filter.district !== "" ? { district: filter.district } : {}),
  };
}

export function matchesTextSearch(
  query: string,
  values: Array<string | undefined | null>,
): boolean {
  const normalized = query.trim().toLowerCase();
  if (normalized === "") {
    return true;
  }
  return values.some((value) =>
    (value ?? "").toLowerCase().includes(normalized),
  );
}

export function matchesPromotionRegion(
  promotion: {
    countryCode?: string;
    department: string;
    province?: string;
    district?: string;
  },
  filter: RegionFilter,
): boolean {
  const promoCountry = (promotion.countryCode ?? DEFAULT_COUNTRY_CODE).toUpperCase();
  if (
    filter.countryCode !== "" &&
    promoCountry !== filter.countryCode.toUpperCase()
  ) {
    return false;
  }
  if (filter.department !== "" && promotion.department !== filter.department) {
    return false;
  }
  if (filter.province !== "" && promotion.province !== filter.province) {
    return false;
  }
  if (filter.district !== "" && promotion.district !== filter.district) {
    return false;
  }
  return true;
}

export {
  inputClass,
  selectClass,
} from "./adminUi";
