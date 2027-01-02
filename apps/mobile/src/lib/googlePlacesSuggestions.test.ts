import assert from "node:assert/strict";
import test from "node:test";
import {
  isOperationalDistrict,
  isOperationalRegion,
} from "@proyecto/backend/limaZones";
import { readFileSync } from "node:fs";
import {
  NO_TEXT_SUGGESTION_MESSAGE,
  suggestionLooksOutsideOperation,
} from "./placeSuggestionFilter.ts";

function placeIsInsideOperation(place: {
  department?: string;
  province?: string;
  district?: string;
}): boolean {
  const department = place.department?.trim() ?? "";
  const province = place.province?.trim() ?? "";
  const district = place.district?.trim() ?? "";
  if (!isOperationalRegion(department, province)) {
    return false;
  }
  if (district === "") {
    return true;
  }
  return isOperationalDistrict(department, province, district);
}

test("la búsqueda por texto no recomienda Cusco ni Cañete", () => {
  assert.equal(
    suggestionLooksOutsideOperation("Plaza de Armas, Cusco, Perú"),
    true,
  );
  assert.equal(
    suggestionLooksOutsideOperation("Malecon, San Vicente de Cañete, Lima"),
    true,
  );
  assert.equal(suggestionLooksOutsideOperation("Huacho, Huaura, Lima"), true);
});

test("la búsqueda por texto sí recomienda Lima y Callao", () => {
  assert.equal(
    suggestionLooksOutsideOperation("Mall del Sur, San Juan de Miraflores, Lima"),
    false,
  );
  assert.equal(
    suggestionLooksOutsideOperation("San Martín de Porres, Lima"),
    false,
  );
  assert.equal(suggestionLooksOutsideOperation("Santa Anita, Lima"), false);
  assert.equal(suggestionLooksOutsideOperation("Bellavista, Callao"), false);
});

test("el mapa muestra el aviso y la búsqueda por texto no lo usa", () => {
  const pin = readFileSync(
    new URL("../components/request/PinPickerScreen.tsx", import.meta.url),
    "utf8",
  );
  const search = readFileSync(
    new URL("../components/AddressAutocomplete.tsx", import.meta.url),
    "utf8",
  );
  assert.equal(pin.includes("OUTSIDE_OPERATION_MESSAGE"), true);
  assert.equal(search.includes("OUTSIDE_OPERATION_MESSAGE"), false);
  const filter = readFileSync(
    new URL("./placeSuggestionFilter.ts", import.meta.url),
    "utf8",
  );
  assert.equal(
    filter.includes("No hay sugerencia en la provincia de Lima."),
    true,
  );
  assert.equal(search.includes("NO_TEXT_SUGGESTION_MESSAGE"), true);
  assert.equal(search.includes("? error.message"), false);
  assert.equal(search.includes(": error.message"), false);
  assert.equal(
    NO_TEXT_SUGGESTION_MESSAGE,
    "No hay sugerencia en la provincia de Lima.",
  );
  assert.equal(
    search.includes("Hercom todavía no opera fuera de Lima Metropolitana"),
    false,
  );
  assert.equal(search.includes("destinationRegionMismatchMessage"), false);
  assert.equal(search.includes("El destino debe estar en"), false);
  assert.equal(search.includes("Esperando tu ubicación"), false);
  assert.equal(search.includes("Buscando destinos cerca de ti"), false);
  assert.equal(search.includes("throw new Error(NO_TEXT_SUGGESTION_MESSAGE)"), true);
});

test("continuar pide departamento y provincia del origen y del destino", () => {
  const client = readFileSync(
    new URL("../screens/ClientDashboard.tsx", import.meta.url),
    "utf8",
  );
  const draft = readFileSync(
    new URL("./addressDraft.ts", import.meta.url),
    "utf8",
  );
  assert.equal(draft.includes("export function destinationDraftHasRegion"), true);
  assert.equal(draft.includes("export function originDraftNeedsRegion"), true);
  assert.equal(client.includes("destinationDraftHasRegion(destination)"), true);
  assert.equal(client.includes("placeIsInsideOperation(destination)"), true);
  assert.equal(client.includes("province.trim() !== \"\""), true);
  assert.equal(client.includes("stripEphemeralOrigin"), false);
  assert.equal(
    readFileSync(
      new URL("./clientRequestDraft.ts", import.meta.url),
      "utf8",
    ).includes("stripEphemeralOrigin"),
    true,
  );
  assert.equal(client.includes("draftRouteNeedsConfirm"), true);
  assert.equal(client.includes("repairDraftRegions"), true);
  assert.equal(client.includes("canContinue &&"), true);
  assert.equal(client.includes("passengerName.trim().length >= 2"), true);
  assert.equal(client.includes("Confirmando la zona del destino."), false);
  assert.equal(client.includes("No se pudo confirmar la zona de ese lugar."), false);
  assert.equal(client.includes("OUTSIDE_OPERATION_MESSAGE"), true);
});

test("casa, favorito y reciente confirman la zona antes de usarse", () => {
  const client = readFileSync(
    new URL("../screens/ClientDashboard.tsx", import.meta.url),
    "utf8",
  );
  assert.equal(client.includes("function selectSavedDestination"), true);
  assert.equal(client.includes("onSelectRecent={selectSavedDestination}"), true);
  assert.equal(client.includes("reverseGeocodePoint(place.lat, place.lng)"), true);
  assert.equal(
    client.includes("addressDraftFromPinResult({"),
    true,
  );
});

test("el mapa distingue un punto de Lima de uno de Cusco", () => {
  assert.equal(
    placeIsInsideOperation({
      department: "Lima",
      province: "Lima",
      district: "Miraflores",
    }),
    true,
  );
  assert.equal(
    placeIsInsideOperation({
      department: "Cusco",
      province: "Cusco",
      district: "Cusco",
    }),
    false,
  );
  assert.equal(
    placeIsInsideOperation({
      department: "Lima",
      province: "Cañete",
      district: "Chilca",
    }),
    false,
  );
});

test("la búsqueda por texto no reescribe otra provincia como Lima", () => {
  const places = readFileSync(
    new URL("./googlePlaces.ts", import.meta.url),
    "utf8",
  );
  assert.equal(places.includes("coerceOperationalRegion"), false);
  assert.equal(
    places.includes('return { department: "Lima", province: "Lima" }'),
    false,
  );
  assert.equal(places.includes("coordinateInsideOperation(place.lat, place.lng)"), false);
  assert.equal(places.includes("return placeIsInsideOperation(place);"), true);
  assert.equal(
    places.includes(
      "La dirección seleccionada no pertenece a una región reconocida de Perú.",
    ),
    false,
  );
  assert.equal(places.includes("Google Places respondió con error"), false);
  assert.equal(places.includes("NO_TEXT_SUGGESTION_MESSAGE"), true);
});

test("extender horas solo vale con el viaje en curso", () => {
  const extensions = readFileSync(
    new URL(
      "../../../../packages/backend/convex/serviceExtensions.ts",
      import.meta.url,
    ),
    "utf8",
  );
  const client = readFileSync(
    new URL("./tripExtension.ts", import.meta.url),
    "utf8",
  );
  assert.equal(extensions.includes('"arrived_destination"'), false);
  assert.equal(client.includes('"arrived_destination"'), false);
  assert.equal(extensions.includes("Solo puedes extender un viaje en curso."), true);
});
