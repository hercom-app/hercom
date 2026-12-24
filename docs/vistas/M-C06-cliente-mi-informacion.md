# M-C06 — Cliente: Mi información

**Cuándo aplica:** `menuSection === "configuracion"` en [ClientDashboard.tsx](../../apps/mobile/src/screens/ClientDashboard.tsx).

| Vista | Archivo |
| --- | --- |
| Mi información | [ClientSettingsScreen.tsx](../../apps/mobile/src/screens/ClientSettingsScreen.tsx) |
| Menú lateral (tarjetas) | [SideDrawer.tsx](../../apps/mobile/src/components/SideDrawer.tsx) |

**Navegación:** drawer → tarjeta de perfil → Mi información. Menú agrupa Pedir servicio / Mis servicios, Soporte / Seguridad. Campos: nombres, apellidos, correo (sin usuario).

**Identidad opcional para pedir:** `createService` no llama a `requireClientIdentity`; el home (`ClientDashboard`) no bloquea el flujo. Mi información sirve para declarar DNI/selfie, no es prerequisito obligatorio en app. Omitido mientras dura esta prueba.