# M-C06 — Cliente: Mi información

**Cuándo aplica:** `menuSection === "configuracion"` en [ClientDashboard.tsx](../../apps/mobile/src/screens/ClientDashboard.tsx).

| Vista | Archivo |
| --- | --- |
| Configuración (menú de cuenta) | [ClientSettingsScreen.tsx](../../apps/mobile/src/screens/ClientSettingsScreen.tsx) |
| Mi información | misma pantalla, vista `profile` |

**Sistema visual:** tema claro de estas dos vistas (canvas `#F7F8FA`, tarjetas blancas, acento `HERCOM_COLORS.primary`). La tarjeta de perfil abre Mi información. Volver en Configuración regresa a pedir servicio.

**Identidad opcional para pedir:** `createService` no llama a `requireClientIdentity`; el home (`ClientDashboard`) no bloquea el flujo. Mi información sirve para declarar DNI/selfie, no es prerequisito obligatorio en app.