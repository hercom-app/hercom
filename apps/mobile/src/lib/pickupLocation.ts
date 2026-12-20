import { Linking, Platform } from "react-native";
import * as Location from "expo-location";
import { reverseGeocodeWithDevice } from "./deviceGeocoding";
import {
  isGoogleMapsApiKeyConfigured,
  reverseGeocodeWithGoogle,
  type ReverseGeocodeResult,
} from "./googleGeocoding";
import { withPickupGpsTimeout } from "./pickupGpsTimeout";

export type PickupLocationResult = ReverseGeocodeResult;

export type LocationAccessStatus = {
  permissionGranted: boolean;
  servicesEnabled: boolean;
};

async function reverseGeocodePickup(
  lat: number,
  lng: number,
): Promise<PickupLocationResult> {
  if (isGoogleMapsApiKeyConfigured()) {
    try {
      return await reverseGeocodeWithGoogle(lat, lng);
    } catch {
      // Si Google falla, intentamos geocoder nativo del dispositivo.
    }
  }
  return reverseGeocodeWithDevice(lat, lng);
}

export async function getLocationAccessStatus(): Promise<LocationAccessStatus> {
  const permission = await Location.getForegroundPermissionsAsync();
  const servicesEnabled = await Location.hasServicesEnabledAsync();
  return {
    permissionGranted: permission.status === "granted",
    servicesEnabled,
  };
}

/**
 * Pide permiso de ubicación en primer plano (diálogo nativo del sistema).
 * Si el usuario denegó antes, indica abrir Ajustes.
 */
export async function ensureLocationAccess(): Promise<void> {
  const current = await Location.getForegroundPermissionsAsync();

  if (current.status === "undetermined") {
    const requested = await Location.requestForegroundPermissionsAsync();
    if (requested.status !== "granted") {
      throw new Error(
        "Necesitamos permiso de ubicación. Acepta el permiso cuando el celular lo solicite.",
      );
    }
  } else if (current.status === "denied") {
    throw new Error(
      Platform.OS === "ios"
        ? "Ubicación bloqueada. Ve a Ajustes → Hercom → Ubicación y elige «Al usar la app»."
        : "Ubicación bloqueada. Ve a Ajustes → Apps → Hercom → Permisos → Ubicación → Permitir.",
    );
  } else if (current.status !== "granted") {
    const requested = await Location.requestForegroundPermissionsAsync();
    if (requested.status !== "granted") {
      throw new Error("Permiso de ubicación no concedido.");
    }
  }

  const servicesEnabled = await Location.hasServicesEnabledAsync();
  if (!servicesEnabled) {
    throw new Error(
      "Activa el GPS del celular (ubicación) en los ajustes rápidos o en Ajustes → Ubicación.",
    );
  }
}

export async function openDeviceLocationSettings(): Promise<void> {
  await Linking.openSettings();
}

/** Dirección y región de un punto elegido en el mapa. */
export async function reverseGeocodePoint(
  lat: number,
  lng: number,
): Promise<PickupLocationResult> {
  return reverseGeocodePickup(lat, lng);
}

export type PickupCoordinates = {
  lat: number;
  lng: number;
};

/** Posición cacheada del SO: solo si es reciente (evita mapa en Lima u otro sitio viejo). */
const LAST_KNOWN_MAX_AGE_MS = 2 * 60 * 1000;

/** Solo GPS — última posición reciente o fix actual. */
export async function readPickupCoordinates(): Promise<PickupCoordinates> {
  await ensureLocationAccess();

  const lastKnown = await Location.getLastKnownPositionAsync();
  const now = Date.now();
  if (
    lastKnown !== null &&
    now - lastKnown.timestamp <= LAST_KNOWN_MAX_AGE_MS
  ) {
    return {
      lat: lastKnown.coords.latitude,
      lng: lastKnown.coords.longitude,
    };
  }

  const position = await withPickupGpsTimeout(
    Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
    }),
  );

  return {
    lat: position.coords.latitude,
    lng: position.coords.longitude,
  };
}

export async function detectPickupLocation(): Promise<PickupLocationResult> {
  const coords = await readPickupCoordinates();
  const result = await reverseGeocodePickup(coords.lat, coords.lng);

  return {
    ...result,
    lat: coords.lat,
    lng: coords.lng,
  };
}

/** Coordenadas ya obtenidas + dirección (sin volver a pedir GPS). */
export async function resolvePickupAddress(
  coords: PickupCoordinates,
): Promise<PickupLocationResult> {
  const result = await reverseGeocodePickup(coords.lat, coords.lng);
  return {
    ...result,
    lat: coords.lat,
    lng: coords.lng,
  };
}

export function formatDetectedRegion(result: PickupLocationResult): string {
  const parts = [result.department];
  if (result.province !== undefined) {
    parts.push(result.province);
  }
  if (result.district !== undefined) {
    parts.push(result.district);
  }
  return parts.join(" · ");
}

export function applyPickupLocationResult(
  result: PickupLocationResult,
  setters: {
    setOrigin: (value: string) => void;
    setOriginLat: (value: number) => void;
    setOriginLng: (value: number) => void;
    setDepartment: (value: string) => void;
    setProvince: (value: string) => void;
    setDistrict: (value: string) => void;
    setDetectedRegionLabel: (value: string) => void;
  },
): void {
  setters.setOrigin(result.address);
  setters.setOriginLat(result.lat);
  setters.setOriginLng(result.lng);
  setters.setDepartment(result.department);
  setters.setProvince(result.province ?? "");
  setters.setDistrict(result.district ?? "");
  setters.setDetectedRegionLabel(formatDetectedRegion(result));
}
