import {
  isOperationalDistrict,
  isOperationalRegion,
  OPERATIONAL_BOUNDS,
  OUTSIDE_OPERATION_MESSAGE,
} from "@proyecto/backend/limaZones";
import {
  matchDepartment,
  matchProvince,
  resolvePeruRegionFromGoogleComponents,
  type PeruRegionMatch,
} from "@proyecto/backend/peruLocations";
import { toPeopleAddress } from "./googleGeocoding";
import {
  isGoogleMapsApiKeyConfigured,
  requireGoogleMapsApiKey,
} from "./googleMapsConfig";
import { googleFetch } from "./googleFetch";

type PlacesNewAddressComponent = {
  longText?: string;
  shortText?: string;
  types?: string[];
};

type TextMatch = {
  startOffset?: number;
  endOffset?: number;
};

type PlacesNewAutocompleteSuggestion = {
  placePrediction?: {
    placeId?: string;
    distanceMeters?: number;
    text?: { text?: string };
    structuredFormat?: {
      mainText?: { text?: string; matches?: TextMatch[] };
      secondaryText?: { text?: string };
    };
  };
};

type PlacesNewAutocompleteResponse = {
  suggestions?: PlacesNewAutocompleteSuggestion[];
  error?: {
    message?: string;
    status?: string;
  };
};

type PlacesNewPlaceDetailsResponse = {
  id?: string;
  formattedAddress?: string;
  location?: {
    latitude?: number;
    longitude?: number;
  };
  addressComponents?: PlacesNewAddressComponent[];
  error?: {
    message?: string;
    status?: string;
  };
};

export type PlaceSuggestion = {
  placeId: string;
  description: string;
  mainText: string;
  secondaryText?: string;
  distanceMeters?: number;
  /** Rangos para resaltar coincidencias con la búsqueda (API Places). */
  mainTextMatches?: Array<{ start: number; end: number }>;
};

const MAX_AUTOCOMPLETE_SUGGESTIONS = 5;

/** Más cercano primero cuando Google envía `distanceMeters` (requiere `origin`). */
function sortSuggestionsByDistance(
  items: PlaceSuggestion[],
): PlaceSuggestion[] {
  const withDistance = items.some(
    (item) => item.distanceMeters !== undefined,
  );
  if (!withDistance) {
    return items;
  }
  return [...items].sort((a, b) => {
    const da = a.distanceMeters;
    const db = b.distanceMeters;
    if (da !== undefined && db !== undefined) {
      return da - db;
    }
    if (da !== undefined) {
      return -1;
    }
    if (db !== undefined) {
      return 1;
    }
    return 0;
  });
}

/** Distancia en línea recta, estilo apps de viaje (ej. 6,5 km). */
export function formatSuggestionDistance(meters: number): string {
  if (!Number.isFinite(meters) || meters < 0) {
    return "";
  }
  if (meters < 1000) {
    return `${Math.max(1, Math.round(meters))} m`;
  }
  const km = meters / 1000;
  const rounded = km >= 10 ? Math.round(km) : Math.round(km * 10) / 10;
  return `${String(rounded).replace(".", ",")} km`;
}

export type SelectedPlace = {
  placeId: string;
  address: string;
  lat: number;
  lng: number;
  department?: string;
  province?: string;
  district?: string;
};

export type AddressRegionFilter = {
  department: string;
  province?: string;
  district?: string;
};

const PLACES_AUTOCOMPLETE_URL =
  "https://places.googleapis.com/v1/places:autocomplete";

function coordinateInsideOperation(lat: number, lng: number): boolean {
  return (
    lat >= OPERATIONAL_BOUNDS.low.latitude &&
    lat <= OPERATIONAL_BOUNDS.high.latitude &&
    lng >= OPERATIONAL_BOUNDS.low.longitude &&
    lng <= OPERATIONAL_BOUNDS.high.longitude
  );
}

/** Ciudades donde Hercom no opera: se descartan aunque Google las devuelva. */
const OUTSIDE_SUGGESTION =
  /\b(arequipa|cusco|cuzco|trujillo|piura|chiclayo|iquitos|huancayo|tacna|puno|cajamarca|chimbote|huaraz|ica|ayacucho|pucallpa|huánuco|huanuco|tarapoto|tumbes)\b/i;

function getComponent(
  components: PlacesNewAddressComponent[],
  ...types: string[]
): string | undefined {
  for (const type of types) {
    const match = components.find((component) => component.types?.includes(type));
    if (match?.longText !== undefined) {
      return match.longText;
    }
  }
  return undefined;
}

function resolveRegionFromPlaceComponents(
  components: PlacesNewAddressComponent[],
): PeruRegionMatch {
  const department = getComponent(components, "administrative_area_level_1");
  const province = getComponent(components, "administrative_area_level_2");
  const districtCandidates = [
    getComponent(components, "locality"),
    getComponent(components, "administrative_area_level_3"),
    getComponent(components, "sublocality_level_1"),
    getComponent(components, "sublocality"),
    getComponent(components, "neighborhood"),
  ].filter((value): value is string => value !== undefined);

  const region = resolvePeruRegionFromGoogleComponents({
    department,
    province,
    districtCandidates,
  });

  if (region === null) {
    throw new Error(
      "La dirección seleccionada no pertenece a una región reconocida de Perú.",
    );
  }

  return region;
}

async function parsePlacesError(response: Response): Promise<string> {
  try {
    const data = (await response.json()) as PlacesNewAutocompleteResponse;
    return (
      data.error?.message ??
      `Google Places respondió con error (${response.status}).`
    );
  } catch {
    return `Google Places respondió con error (${response.status}).`;
  }
}

export function isGooglePlacesConfigured(): boolean {
  return isGoogleMapsApiKeyConfigured();
}

function isValidCoordinate(lat: number, lng: number): boolean {
  return (
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180
  );
}

export function placeIsInsideOperation(place: {
  department?: string;
  province?: string;
  district?: string;
}): boolean {
  const department = matchDepartment(place.department) ?? place.department?.trim() ?? "";
  const province =
    department === ""
      ? (place.province?.trim() ?? "")
      : (matchProvince(department, place.province) ?? place.province?.trim() ?? "");
  if (!isOperationalRegion(department, province)) {
    return false;
  }
  const district = place.district?.trim() ?? "";
  if (district === "") {
    return true;
  }
  return isOperationalDistrict(department, province, district);
}

export function selectedPlaceMatchesRegion(
  place: SelectedPlace,
  region: AddressRegionFilter,
): boolean {
  const insideMetro = coordinateInsideOperation(place.lat, place.lng);
  if (
    insideMetro &&
    (region.department === "" || region.department === "Lima" || region.department === "Callao")
  ) {
    return true;
  }

  if (!placeIsInsideOperation(place)) {
    return false;
  }

  if (region.department === "") {
    return true;
  }

  const placeDepartment = matchDepartment(place.department);
  if (placeDepartment !== region.department) {
    return false;
  }

  if (region.province !== undefined && region.province !== "") {
    const placeProvince = matchProvince(region.department, place.province);
    if (placeProvince !== region.province) {
      return false;
    }
  }

  return true;
}

/**
 * Departamentos vecinos para viajes urbanos (ej. Callao ↔ Lima).
 * Ampliar según operación en otras ciudades.
 */
const ADJACENT_PERU_DEPARTMENTS: Record<string, readonly string[]> = {
  Callao: ["Lima"],
  Lima: ["Callao"],
};

function formatAdjacentDepartmentsLabel(originDepartment: string): string {
  const neighbors = ADJACENT_PERU_DEPARTMENTS[originDepartment] ?? [];
  if (neighbors.length === 0) {
    return originDepartment;
  }
  return `${originDepartment} o ${neighbors.join(", ")}`;
}

/** Destino: mismo departamento del recojo o departamento aledaño permitido. */
export function selectedPlaceMatchesDestinationRegion(
  place: SelectedPlace,
  pickupRegion: AddressRegionFilter,
): boolean {
  if (coordinateInsideOperation(place.lat, place.lng)) {
    return true;
  }

  const placeDepartment = matchDepartment(place.department);
  if (placeDepartment === undefined) {
    return false;
  }

  if (!placeIsInsideOperation(place)) {
    return false;
  }

  if (pickupRegion.department === "") {
    return true;
  }

  const originDepartment = pickupRegion.department;
  if (placeDepartment === originDepartment) {
    return true;
  }

  const neighbors = ADJACENT_PERU_DEPARTMENTS[originDepartment];
  return neighbors?.includes(placeDepartment) ?? false;
}

export function destinationRegionMismatchMessage(
  pickupRegion: AddressRegionFilter,
): string {
  if (pickupRegion.department === "") {
    return OUTSIDE_OPERATION_MESSAGE;
  }
  return `El destino debe estar en ${formatAdjacentDepartmentsLabel(pickupRegion.department)}.`;
}

export function formatRegionScopeLabel(region: AddressRegionFilter): string {
  if (region.department === "") {
    return "tu zona (GPS)";
  }
  const parts = [region.department];
  if (region.province !== undefined && region.province !== "") {
    parts.push(`prov. ${region.province}`);
  }
  return parts.join(" · ");
}

export async function fetchPlaceSuggestions(
  input: string,
  options: {
    region: AddressRegionFilter;
    sessionToken: string;
    gpsCenter?: { lat: number; lng: number };
  },
): Promise<PlaceSuggestion[]> {
  const trimmed = input.trim();
  if (trimmed.length < 3) {
    return [];
  }

  const apiKey = requireGoogleMapsApiKey();
  const body: Record<string, unknown> = {
    input: trimmed,
    includedRegionCodes: ["PE"],
    languageCode: "es",
    regionCode: "PE",
    sessionToken: options.sessionToken,
    locationRestriction: {
      rectangle: {
        low: {
          latitude: OPERATIONAL_BOUNDS.low.latitude,
          longitude: OPERATIONAL_BOUNDS.low.longitude,
        },
        high: {
          latitude: OPERATIONAL_BOUNDS.high.latitude,
          longitude: OPERATIONAL_BOUNDS.high.longitude,
        },
      },
    },
  };

  if (
    options.gpsCenter !== undefined &&
    isValidCoordinate(options.gpsCenter.lat, options.gpsCenter.lng) &&
    coordinateInsideOperation(options.gpsCenter.lat, options.gpsCenter.lng)
  ) {
    body.origin = {
      latitude: options.gpsCenter.lat,
      longitude: options.gpsCenter.lng,
    };
  }

  const response = await googleFetch(PLACES_AUTOCOMPLETE_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Goog-Api-Key": apiKey,
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    throw new Error(await parsePlacesError(response));
  }

  const data = (await response.json()) as PlacesNewAutocompleteResponse;
  const suggestions = data.suggestions ?? [];

  // Google ya restringe a Perú (includedRegionCodes) y sesga por GPS.
  // La validación fuerte de departamento/provincia ocurre al elegir (Place Details).
  const items = suggestions
    .map((suggestion): PlaceSuggestion | null => {
      const prediction = suggestion.placePrediction;
      if (prediction === undefined) {
        return null;
      }
      const placeId = prediction.placeId;
      const description = prediction.text?.text;
      if (placeId === undefined || description === undefined) {
        return null;
      }
      const mainText =
        prediction.structuredFormat?.mainText?.text ?? description;
      const item: PlaceSuggestion = {
        placeId,
        description,
        mainText,
      };
      const secondaryText = prediction.structuredFormat?.secondaryText?.text;
      if (secondaryText !== undefined) {
        item.secondaryText = secondaryText;
      }
      if (prediction.distanceMeters !== undefined) {
        item.distanceMeters = prediction.distanceMeters;
      }
      const apiMatches = prediction.structuredFormat?.mainText?.matches;
      if (apiMatches !== undefined && apiMatches.length > 0) {
        item.mainTextMatches = apiMatches
          .filter(
            (match) =>
              match.startOffset !== undefined && match.endOffset !== undefined,
          )
          .map((match) => ({
            start: match.startOffset as number,
            end: match.endOffset as number,
          }));
      }
      return item;
    })
    .filter((item): item is PlaceSuggestion => item !== null)
    .filter(
      (item) =>
        !OUTSIDE_SUGGESTION.test(
          `${item.description} ${item.secondaryText ?? ""}`,
        ),
    );

  return sortSuggestionsByDistance(items).slice(
    0,
    MAX_AUTOCOMPLETE_SUGGESTIONS,
  );
}

export async function fetchPlaceDetails(
  placeId: string,
  sessionToken: string,
): Promise<SelectedPlace> {
  const apiKey = requireGoogleMapsApiKey();
  const params = new URLSearchParams({ sessionToken });
  const response = await googleFetch(
    `https://places.googleapis.com/v1/places/${encodeURIComponent(placeId)}?${params.toString()}`,
    {
      headers: {
        "X-Goog-Api-Key": apiKey,
        "X-Goog-FieldMask": "id,formattedAddress,location,addressComponents",
      },
    },
  );

  if (!response.ok) {
    throw new Error(await parsePlacesError(response));
  }

  const data = (await response.json()) as PlacesNewPlaceDetailsResponse;
  if (
    data.formattedAddress === undefined ||
    data.location?.latitude === undefined ||
    data.location.longitude === undefined ||
    data.addressComponents === undefined
  ) {
    throw new Error(
      data.error?.message ?? "Google Places no devolvió el detalle del lugar.",
    );
  }

  const lat = data.location.latitude;
  const lng = data.location.longitude;
  const region = coerceOperationalRegion(
    resolveRegionFromPlaceComponents(data.addressComponents),
    lat,
    lng,
  );

  return {
    placeId,
    address: toPeopleAddress(data.formattedAddress),
    lat,
    lng,
    ...(region.province !== undefined ? { province: region.province } : {}),
    ...(region.district !== undefined ? { district: region.district } : {}),
    department: region.department,
  };
}

/** Si el pin está en Lima o el Callao, no guardes otra provincia por un nombre mal leído. */
function coerceOperationalRegion(
  region: PeruRegionMatch,
  lat: number,
  lng: number,
): PeruRegionMatch {
  if (!coordinateInsideOperation(lat, lng)) {
    return region;
  }
  const province = region.province ?? "";
  const district = region.district ?? "";
  const namedOperational =
    isOperationalRegion(region.department, province) &&
    (district === "" || isOperationalDistrict(region.department, province, district));
  if (namedOperational) {
    return region;
  }
  if (district !== "" && isOperationalDistrict("Callao", "Callao", district)) {
    return { department: "Callao", province: "Callao", district };
  }
  if (district !== "" && isOperationalDistrict("Lima", "Lima", district)) {
    return { department: "Lima", province: "Lima", district };
  }
  return { department: "Lima", province: "Lima" };
}

export function createPlacesSessionToken(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
}
