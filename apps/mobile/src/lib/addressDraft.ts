import type { SelectedPlace } from "./googlePlaces";

export type AddressDraft = {
  address: string;
  lat: number | null;
  lng: number | null;
  placeId: string | null;
  department?: string;
  province?: string;
  district?: string;
};

export function createEmptyAddressDraft(): AddressDraft {
  return {
    address: "",
    lat: null,
    lng: null,
    placeId: null,
  };
}

export function addressDraftFromText(address: string): AddressDraft {
  return {
    address,
    lat: null,
    lng: null,
    placeId: null,
  };
}

export function addressDraftFromPlace(place: SelectedPlace): AddressDraft {
  return {
    address: place.address,
    lat: place.lat,
    lng: place.lng,
    placeId: place.placeId,
    ...(place.department !== undefined && place.department.trim() !== ""
      ? { department: place.department.trim() }
      : {}),
    ...(place.province !== undefined && place.province.trim() !== ""
      ? { province: place.province.trim() }
      : {}),
    ...(place.district !== undefined && place.district.trim() !== ""
      ? { district: place.district.trim() }
      : {}),
  };
}

export function addressDraftFromPinResult(result: {
  address: string;
  lat: number;
  lng: number;
  department: string;
  province?: string;
  district?: string;
}): AddressDraft {
  return {
    address: result.address,
    lat: result.lat,
    lng: result.lng,
    placeId: null,
    department: result.department,
    ...(result.province !== undefined && result.province.trim() !== ""
      ? { province: result.province.trim() }
      : {}),
    ...(result.district !== undefined && result.district.trim() !== ""
      ? { district: result.district.trim() }
      : {}),
  };
}

/** El servidor exige departamento y provincia. Sin eso el destino no puede seguir. */
export function destinationDraftHasRegion(draft: AddressDraft): boolean {
  return (
    draft.address.trim() !== "" &&
    draft.lat !== null &&
    draft.lng !== null &&
    (draft.department?.trim() ?? "") !== "" &&
    (draft.province?.trim() ?? "") !== ""
  );
}

export function destinationDraftNeedsRegion(draft: AddressDraft): boolean {
  return (
    draft.address.trim() !== "" &&
    draft.lat !== null &&
    draft.lng !== null &&
    !destinationDraftHasRegion(draft)
  );
}

/** El servidor exige departamento y provincia también en el recojo. */
export function originDraftNeedsRegion(draft: {
  origin: string;
  originLat: number | null;
  originLng: number | null;
  department: string;
  province: string;
}): boolean {
  return (
    draft.origin.trim() !== "" &&
    draft.originLat !== null &&
    draft.originLng !== null &&
    (draft.department.trim() === "" || draft.province.trim() === "")
  );
}

export function toServiceLocation(draft: AddressDraft): {
  address: string;
  lat: number;
  lng: number;
  countryCode?: string;
  department?: string;
  province?: string;
  district?: string;
} {
  const department = draft.department?.trim() ?? "";
  return {
    address: draft.address.trim(),
    lat: draft.lat ?? 0,
    lng: draft.lng ?? 0,
    ...(department !== ""
      ? { countryCode: "PE" as const, department }
      : {}),
    ...(draft.province !== undefined && draft.province.trim() !== ""
      ? { province: draft.province.trim() }
      : {}),
    ...(draft.district !== undefined && draft.district.trim() !== ""
      ? { district: draft.district.trim() }
      : {}),
  };
}
