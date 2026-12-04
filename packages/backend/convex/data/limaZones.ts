/**
 * Zonas de administración de Lima Metropolitana (43 distritos).
 * Cada admin de zona ve los choferes inscritos y los servicios cuyo recojo cae
 * en alguno de sus distritos. Los nombres deben coincidir con `PERU_DISTRICTS`
 * ("Lima|Lima") porque así se guardan en la inscripción del chofer.
 */
export type LimaZone = {
  key: "norte" | "sur" | "este" | "centro_oeste";
  label: string;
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

/** Convierte una zona en filas de `adminDistrictScopes`. */
export function limaZoneScopes(zone: LimaZone) {
  return zone.districts.map((district) => ({
    countryCode: "PE",
    department: LIMA_DEPARTMENT,
    province: LIMA_PROVINCE,
    district,
  }));
}
