import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";

const convexDir = join(dirname(fileURLToPath(import.meta.url)), "..");

/** Acciones de la app cuyo rechazo tiene que llegar como frase, no como Server Error. */
const FLOW_FILES = [
  "services.ts",
  "serviceMessages.ts",
  "serviceOffers.ts",
  "tripCalls.ts",
  "serviceChecklists.ts",
  "payments.ts",
  "serviceExtensions.ts",
  "serviceTracking.ts",
  "accountDeletion.ts",
  "drivers.ts",
  "support.ts",
  "notifications.ts",
  "savedPlaces.ts",
  "driverApplications.ts",
  "walletTopUps.ts",
  "driverWallets.ts",
  "reniec.ts",
  "verificape.ts",
  "factiliza.ts",
  "ratingTags.ts",
  "data/limaZones.ts",
  "lib/vehicleChecklistPhotos.ts",
  "lib/identity.ts",
  "lib/driverLocation.ts",
  "lib/age.ts",
  "lib/firstTrips.ts",
  "lib/driverTopUpPackages.ts",
  "lib/reniecDriverQuota.ts",
  "lib/fetchFactilizaDni.ts",
  "lib/mercadopago.ts",
];

test("el flujo de la app no rechaza con throw new Error", () => {
  const leftovers: string[] = [];
  for (const relative of FLOW_FILES) {
    const source = readFileSync(join(convexDir, relative), "utf8");
    if (source.includes("throw new Error(")) {
      leftovers.push(relative);
    }
  }
  assert.deepEqual(leftovers, []);
});

test("el código, el chat cerrado y el chofer no disponible usan ConvexError", () => {
  const services = readFileSync(join(convexDir, "services.ts"), "utf8");
  const chat = readFileSync(join(convexDir, "serviceMessages.ts"), "utf8");
  const offers = readFileSync(join(convexDir, "serviceOffers.ts"), "utf8");
  assert.equal(
    services.includes('userError("Código de seguridad equivocado, intente nuevamente")'),
    true,
  );
  assert.equal(
    chat.includes('throw new ConvexError("El chat se cierra cuando empieza el viaje.")'),
    true,
  );
  assert.equal(
    offers.includes('throw new ConvexError("El chofer ya no está disponible.")'),
    true,
  );
  assert.equal(
    services.includes(
      "Puedes editar partida o destino solo antes de enviar el anticipo.",
    ),
    true,
  );
  assert.equal(
    services.includes(
      "Puedes editar partida o destino cuando el viaje está aceptado o en curso.",
    ),
    false,
  );
});

test("la llamada cerrada dice que el viaje ya empezó", () => {
  const calls = readFileSync(join(convexDir, "tripCalls.ts"), "utf8");
  const checklists = readFileSync(join(convexDir, "serviceChecklists.ts"), "utf8");
  const services = readFileSync(join(convexDir, "services.ts"), "utf8");
  assert.equal(
    calls.includes("La llamada se cierra cuando empieza el viaje."),
    true,
  );
  assert.equal(calls.includes("hasta que el chofer llega"), false);
  assert.equal(
    checklists.includes(
      "El checklist se registra cuando el chofer ya llegó al punto de recojo.",
    ),
    true,
  );
  assert.equal(checklists.includes("arrived_pickup."), false);
  assert.equal(
    services.includes("Esa acción no corresponde al momento actual del viaje."),
    true,
  );
  assert.equal(services.includes("Transición no permitida"), false);
});

test("la extensión de horas no acepta un viaje que ya llegó", () => {
  const extensions = readFileSync(join(convexDir, "serviceExtensions.ts"), "utf8");
  assert.equal(extensions.includes('"arrived_destination"'), false);
  assert.equal(
    extensions.includes("Solo puedes extender un viaje en curso."),
    true,
  );
});

test("requireDriver y la identidad del cliente entregan el rechazo al teléfono", () => {
  const auth = readFileSync(join(convexDir, "lib/auth.ts"), "utf8");
  const users = readFileSync(join(convexDir, "users.ts"), "utf8");
  assert.equal(
    auth.includes(
      'throw new ConvexError("No autorizado: el usuario no tiene perfil de chofer.")',
    ),
    true,
  );
  assert.equal(
    users.includes('throw new ConvexError("El DNI debe tener exactamente 8 dígitos.")'),
    true,
  );
  assert.equal(
    users.includes('throw new ConvexError("Ingresa tus nombres y apellidos.")'),
    true,
  );
});

test("los archivos del flujo siguen en convex", () => {
  const names = new Set(readdirSync(convexDir));
  assert.equal(names.has("services.ts"), true);
});
