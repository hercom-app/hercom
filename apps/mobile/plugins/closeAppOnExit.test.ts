import assert from "node:assert/strict";
import { createRequire } from "node:module";
import test from "node:test";

const require = createRequire(import.meta.url);
const { patchMainActivity } = require("./closeAppOnExit.js");

const KOTLIN = `class MainActivity : ReactActivity() {
  override fun getMainComponentName(): String = "main"
}
`;

test("el atrás por defecto cierra la tarea raíz", () => {
  const patched = patchMainActivity(KOTLIN, "kt");
  assert.match(patched, /override fun invokeDefaultOnBackPressed\(\)/);
  assert.match(patched, /finishAndRemoveTask\(\)/);
  assert.match(patched, /super\.invokeDefaultOnBackPressed\(\)/);
});

test("no duplica el cierre si el archivo ya lo tiene", () => {
  const once = patchMainActivity(KOTLIN, "kt");
  const twice = patchMainActivity(once, "kt");
  assert.equal(twice, once);
});

const EXPO_TEMPLATE = `class MainActivity : ReactActivity() {
  override fun getMainComponentName(): String = "main"

  override fun invokeDefaultOnBackPressed() {
      if (Build.VERSION.SDK_INT <= Build.VERSION_CODES.R) {
          if (!moveTaskToBack(false)) {
              super.invokeDefaultOnBackPressed()
          }
          return
      }
      super.invokeDefaultOnBackPressed()
  }
}
`;

test("reemplaza el método que ya trae la plantilla de Expo", () => {
  const patched = patchMainActivity(EXPO_TEMPLATE, "kt");
  const matches = patched.match(/fun invokeDefaultOnBackPressed\(/g) ?? [];
  assert.equal(matches.length, 1);
  assert.match(patched, /finishAndRemoveTask\(\)/);
  assert.equal(patchMainActivity(patched, "kt"), patched);
});
