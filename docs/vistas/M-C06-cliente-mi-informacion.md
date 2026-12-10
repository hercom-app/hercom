# M-C06 — Cliente: Mi información

**Cuándo aplica:** `menuSection === "configuracion"` en [ClientDashboard.tsx](../../apps/mobile/src/screens/ClientDashboard.tsx).

| Estado | Pantalla |
| --- | --- |
| Identidad incompleta | [ClientIdentityForm.tsx](../../apps/mobile/src/screens/ClientIdentityForm.tsx) |
| Identidad completa | [ClientSettingsScreen.tsx](../../apps/mobile/src/screens/ClientSettingsScreen.tsx) |

**Sistema visual:** canvas `#F5F5F7`, tarjetas blancas AceBus, legal con glass suave, CTA «Guardar» con `HERCOM_COLORS.primary`. Primitivos en [ClientAccountUi.tsx](../../apps/mobile/src/components/client/ClientAccountUi.tsx).

**Identidad opcional para pedir:** `createService` no llama a `requireClientIdentity`; el home (`ClientDashboard`) no bloquea el flujo. Mi información sirve para declarar DNI/selfie, no es prerequisito obligatorio en app.