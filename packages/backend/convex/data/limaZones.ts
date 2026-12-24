/**
 * Zonas de administración de Lima Metropolitana (43 distritos).
 * Cada admin de zona ve los choferes inscritos y los servicios cuyo recojo cae
 * en alguno de sus distritos. Los nombres deben coincidir con `PERU_DISTRICTS`
 * ("Lima|Lima") porque así se guardan en la inscripción del chofer.
 */
import { ConvexError } from "convex/values";

export type LimaZoneKey = "norte" | "sur" | "este" | "centro_oeste";
export type AdminZoneKey = LimaZoneKey | "callao";

export type LimaZone = {
  key: LimaZoneKey;
  label: string;
  districts: readonly string[];
};

export type AdminZone = {
  key: AdminZoneKey;
  label: string;
  department: string;
  province: string;
  districts: readonly string[];
};

export const LIMA_ZONES: readonly LimaZone[] = [
  {
    key: "norte",
    label: "Lima Norte",
    districts: [
      "Ancón",
      "Carabayllo",
      "Comas",
      "Independencia",
      "Los Olivos",
      "Puente Piedra",
      "San Martín de Porres",
      "Santa Rosa",
    ],
  },
  {
    key: "sur",
    label: "Lima Sur",
    districts: [
      "Barranco",
      "Chorrillos",
      "Lurín",
      "Miraflores",
      "Pachacámac",
      "Pucusana",
      "Punta Hermosa",
      "Punta Negra",
      "San Bartolo",
      "San Juan de Miraflores",
      "Santa María del Mar",
      "Santiago de Surco",
      "Villa El Salvador",
      "Villa María del Triunfo",
    ],
  },
  {
    key: "este",
    label: "Lima Este",
    districts: [
      "Ate",
      "Chaclacayo",
      "Cieneguilla",
      "El Agustino",
      "La Molina",
      "Lurigancho-Chosica",
      "San Juan de Lurigancho",
      "Santa Anita",
    ],
  },
  {
    key: "centro_oeste",
    label: "Lima Centro-Oeste",
    districts: [
      "Breña",
      "Cercado de Lima",
      "Jesús María",
      "La Victoria",
      "Lince",
      "Magdalena del Mar",
      "Pueblo Libre",
      "Rímac",
      "San Borja",
      "San Isidro",
      "San Luis",
      "San Miguel",
      "Surquillo",
    ],
  },
] as const;

export const LIMA_DEPARTMENT = "Lima";
export const LIMA_PROVINCE = "Lima";
export const CALLAO_DEPARTMENT = "Callao";
export const CALLAO_PROVINCE = "Callao";

/** Provincia constitucional del Callao (6 distritos). */
export const CALLAO_ZONE: AdminZone = {
  key: "callao",
  label: "Callao",
  department: CALLAO_DEPARTMENT,
  province: CALLAO_PROVINCE,
  districts: [
    "Bellavista",
    "Callao",
    "Carmen de la Legua Reynoso",
    "La Perla",
    "La Punta",
    "Ventanilla",
  ],
};

/** Convierte una zona en filas de `adminDistrictScopes`. */
export function adminZoneScopes(zone: Pick<AdminZone, "department" | "province" | "districts">) {
  return zone.districts.map((district) => ({
    countryCode: "PE",
    department: zone.department,
    province: zone.province,
    district,
  }));
}

/** @deprecated Usar adminZoneScopes */
export function limaZoneScopes(zone: LimaZone) {
  return adminZoneScopes({
    department: LIMA_DEPARTMENT,
    province: LIMA_PROVINCE,
    districts: zone.districts,
  });
}

export function limaZoneAsAdminZone(zone: LimaZone): AdminZone {
  return {
    key: zone.key,
    label: zone.label,
    department: LIMA_DEPARTMENT,
    province: LIMA_PROVINCE,
    districts: zone.districts,
  };
}

export const ADMIN_ZONES: readonly AdminZone[] = [
  ...LIMA_ZONES.map(limaZoneAsAdminZone),
  CALLAO_ZONE,
];

export function findAdminZone(key: AdminZoneKey): AdminZone | undefined {
  return ADMIN_ZONES.find((zone) => zone.key === key);
}

/**
 * Cobertura vigente de Hercom. No hay filas de esto en la base:
 * la lista vive aquí y el resto de la app la consulta.
 * Lima Metropolitana (provincia de Lima, 4 zonas) y la provincia
 * constitucional del Callao (1 zona). Otras provincias o departamentos
 * no se ofrecen en combos, inscripciones, pedidos ni sugerencias.
 */
export const OPERATIONAL_REGIONS = [
  { department: LIMA_DEPARTMENT, province: LIMA_PROVINCE },
  { department: CALLAO_DEPARTMENT, province: CALLAO_PROVINCE },
] as const;

/**
 * Rectángulo que cubre Lima Metropolitana y el Callao.
 * Places lo usa como restricción dura (no solo sesgo).
 * Norte Ancón, sur San Bartolo, oeste La Punta, este Chosica.
 */
export const OPERATIONAL_BOUNDS = {
  low: { latitude: -12.62, longitude: -77.23 },
  high: { latitude: -11.72, longitude: -76.6 },
} as const;

export const OUTSIDE_OPERATION_MESSAGE =
  "Hercom todavía no opera Fuera de las provincias de Lima y el Callao.";

/** Inscripción de choferes: las mismas regiones donde hay operación. */
export const DRIVER_REGISTRATION_REGIONS = OPERATIONAL_REGIONS;

export function isOperationalRegion(
  department: string,
  province: string,
): boolean {
  const departmentTrim = department.trim();
  const provinceTrim = province.trim();
  return OPERATIONAL_REGIONS.some(
    (region) =>
      region.department === departmentTrim && region.province === provinceTrim,
  );
}

export function listOperationalDepartments(): string[] {
  return [...new Set(OPERATIONAL_REGIONS.map((region) => region.department))];
}

export function listOperationalProvinces(department: string): string[] {
  const departmentTrim = department.trim();
  return OPERATIONAL_REGIONS.filter(
    (region) => region.department === departmentTrim,
  ).map((region) => region.province);
}

export function adminZonesForDepartment(department: string): AdminZone[] {
  const departmentTrim = department.trim();
  return ADMIN_ZONES.filter((zone) => zone.department === departmentTrim);
}

export function adminZonesForRegion(
  department: string,
  province: string,
): AdminZone[] {
  const departmentTrim = department.trim();
  const provinceTrim = province.trim();
  return ADMIN_ZONES.filter(
    (zone) =>
      zone.department === departmentTrim && zone.province === provinceTrim,
  );
}

export function isOperationalDistrict(
  department: string,
  province: string,
  district: string,
): boolean {
  return adminZoneLabelForDistrict(department, province, district) !== null;
}

export function assertOperationalLocation(location: {
  department?: string;
  province?: string;
  district?: string;
}): void {
  const department = location.department?.trim() ?? "";
  const province = location.province?.trim() ?? "";
  const district = location.district?.trim() ?? "";
  if (!isOperationalRegion(department, province)) {
    throw new ConvexError(OUTSIDE_OPERATION_MESSAGE);
  }
  if (district !== "" && !isOperationalDistrict(department, province, district)) {
    throw new ConvexError(OUTSIDE_OPERATION_MESSAGE);
  }
}

export function isDriverRegistrationRegion(
  department: string,
  province: string,
): boolean {
  const departmentTrim = department.trim();
  const provinceTrim = province.trim();
  return DRIVER_REGISTRATION_REGIONS.some(
    (region) =>
      region.department === departmentTrim && region.province === provinceTrim,
  );
}

export function listDriverRegistrationDepartments(): string[] {
  return [...new Set(DRIVER_REGISTRATION_REGIONS.map((r) => r.department))];
}

export function listDriverRegistrationProvinces(department: string): string[] {
  const departmentTrim = department.trim();
  return DRIVER_REGISTRATION_REGIONS.filter(
    (region) => region.department === departmentTrim,
  ).map((region) => region.province);
}

/** Etiqueta de zona operativa (Lima Norte, Callao, etc.) si el distrito pertenece a una. */
export function adminZoneLabelForDistrict(
  department: string,
  province: string,
  district: string,
): string | null {
  const dist = district.trim();
  if (dist === "") {
    return null;
  }
  const d = department.trim();
  const p = province.trim();
  for (const zone of ADMIN_ZONES) {
    if (
      zone.department === d &&
      zone.province === p &&
      zone.districts.includes(dist)
    ) {
      return zone.label;
    }
  }
  return null;
}
