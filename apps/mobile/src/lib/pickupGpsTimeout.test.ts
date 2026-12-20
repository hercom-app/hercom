import assert from "node:assert/strict";
import test from "node:test";
import { withPickupGpsTimeout } from "./pickupGpsTimeout.ts";

test("QA-05 un fix de GPS a tiempo se usa", async () => {
  const coords = await withPickupGpsTimeout(
    Promise.resolve({ lat: -12.1, lng: -77.0 }),
  );
  assert.equal(coords.lat, -12.1);
});

test("QA-05 si el GPS no responde, el recojo deja de esperar", async () => {
  await assert.rejects(
    () => withPickupGpsTimeout(new Promise(() => {}), 30),
    /ubicación a tiempo/,
  );
});

test("QA-05 permiso denegado conserva el mensaje de ubicación", async () => {
  await assert.rejects(
    () =>
      withPickupGpsTimeout(
        Promise.reject(
          new Error(
            "Ubicación bloqueada. Ve a Ajustes → Apps → Hercom → Permisos → Ubicación → Permitir.",
          ),
        ),
      ),
    /Ubicación bloqueada/,
  );
});
