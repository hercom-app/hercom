import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  shouldCaptureConvexError,
  userFacingConvexText,
} from "./convexErrorClassify.ts";

const WRONG_CODE = "Código de seguridad equivocado, intente nuevamente";

const PRODUCTION_WRAPPER =
  "[CONVEX M(services:startTripWithCode)]\n[Request ID: fd4c0f4db2c8ed7eb] Server Error\nCalled by client";

test("código equivocado se muestra aunque Convex envuelva el error", () => {
  assert.equal(
    userFacingConvexText({ structured: WRONG_CODE, raw: PRODUCTION_WRAPPER }),
    WRONG_CODE,
  );
  assert.equal(shouldCaptureConvexError(`${WRONG_CODE}\n${PRODUCTION_WRAPPER}`), false);
});

test("el texto viejo del servidor se traduce al mensaje del chofer", () => {
  assert.equal(
    userFacingConvexText({
      structured: "Código de seguridad incorrecto.",
      raw: "Código de seguridad incorrecto.",
    }),
    WRONG_CODE,
  );
});

test("un Server Error sin mensaje de negocio no tiene texto de negocio", () => {
  assert.equal(userFacingConvexText({ structured: null, raw: PRODUCTION_WRAPPER }), null);
  assert.equal(shouldCaptureConvexError(PRODUCTION_WRAPPER), true);
});

test("la tarjeta del viaje no pinta error.message", () => {
  const source = readFileSync(new URL("../components/ServiceCard.tsx", import.meta.url), "utf8");
  assert.equal(source.includes("error.message"), false);
  assert.equal(
    source.includes('convexErrorMessage(error, "No se pudo iniciar el viaje.")'),
    true,
  );
});

test("editar la ruta no pinta error.message", () => {
  const client = readFileSync(new URL("../screens/ClientDashboard.tsx", import.meta.url), "utf8");
  assert.equal(client.includes("error.message"), false);
  assert.equal(
    client.includes('convexErrorMessage(error, "No se pudo actualizar la ruta.")'),
    true,
  );
  assert.equal(client.includes("setEditRouteOpen(true)"), true);
  assert.equal(client.includes("PickupReviewModal"), true);
  const edit = readFileSync(
    new URL("../components/EditTripLocationsModal.tsx", import.meta.url),
    "utf8",
  );
  assert.equal(edit.includes("PinPickerScreen"), true);
  assert.equal(edit.includes("Elegir en el mapa"), true);
  assert.equal(edit.includes("placeIsInsideOperation"), true);
  const review = readFileSync(
    new URL("../components/PickupReviewModal.tsx", import.meta.url),
    "utf8",
  );
  assert.equal(
    review.includes(
      "Hercom no se responsabiliza por ingresar mal el dato de punto de partida.",
    ),
    true,
  );
});

test("el aviso del micrófono dura hasta que inicia el viaje", () => {
  const disclosure = readFileSync(
    new URL("../components/MicrophoneDisclosure.tsx", import.meta.url),
    "utf8",
  );
  const permission = readFileSync(
    new URL("./microphonePermission.ts", import.meta.url),
    "utf8",
  );
  assert.equal(disclosure.includes("hasta que el chofer llega"), false);
  assert.equal(permission.includes("hasta que el chofer llega"), false);
  assert.equal(disclosure.includes("inicia el viaje"), true);
  assert.equal(permission.includes("hasta que inicia el viaje"), true);
});

test("aceptar oferta, valorar y cerrar sesión no pintan error.message", () => {
  const client = readFileSync(new URL("../screens/ClientDashboard.tsx", import.meta.url), "utf8");
  const driver = readFileSync(new URL("../screens/DriverDashboard.tsx", import.meta.url), "utf8");
  const profile = readFileSync(
    new URL("../components/driver/DriverProfileTab.tsx", import.meta.url),
    "utf8",
  );
  assert.equal(client.includes("offer.canAccept === false"), true);
  assert.equal(
    client.includes('convexErrorMessage(error, "No se pudo aceptar la oferta.")'),
    true,
  );
  assert.equal(driver.includes("error.message"), false);
  assert.equal(profile.includes("error.message"), false);
  assert.equal(
    driver.includes('convexErrorMessage(error, "No se pudo enviar la valoración.")'),
    true,
  );
  assert.equal(
    profile.includes("No se pudo cerrar la sesión en este teléfono. Inténtalo de nuevo."),
    true,
  );
});
