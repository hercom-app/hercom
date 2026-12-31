# Flujo «Inicio de sesión» (Passenger)

Referencia **validada en Figma** y **implementada en la app**. El resto de pantallas del cliente y chofer siguen el Mobility anterior hasta migrarlas **una por una**; no mezclar este patrón en otras vistas sin pasar por diseño.

**Figma:** archivo [HERCOM](https://www.figma.com/design/HZn7awtFhXyyRgThOa2XHU/HERCOM), página **Passenger**, sección **`inicio de sesión`** (`node` sección `1:6574`).

**Sistema de diseño general:** [mobility-design-system.md](mobility-design-system.md) · **Mapa kit:** [mapa-hercom-kit.md](mapa-hercom-kit.md).

---

## Orden del flujo (como inDriver / Yango)

Patrón: **entrar primero, onboard después del login**.

| Paso | Pantalla Figma | Cuándo |
| --- | --- | --- |
| 1 | Splash | Arranque (splash nativo + marca Hercom). |
| 2 | Iniciar Sesión | Sin sesión. |
| 3 | Correo | Si el usuario elige correo. |
| 4 | Correo código OTP | Tras enviar el código. |
| — | *(sesión creada)* | Google o OTP exitoso. |
| 5 | Onboard 1 → 2 → 3 | Primera vez tras login (omitir permitido). |
| 6 | Setup | Si faltan nombres / apellido en perfil. |
| 7 | Permisos | Primera vez (ubicación + notificaciones). |
| 8 | Permisos ubicación desactivada | Si no concedió ubicación en el paso 7. |
| 9 | Home | App cliente habitual. |

**Congelado (no rediseñar sin tu OK):** Splash e **Iniciar Sesión** (mapa azul, tarjeta, Google, pie legal).

---

## Inventario de las 10 vistas en Figma

| Vista | Frame (nombre) | Notas |
| --- | --- | --- |
| Splash | `Splash` `2167:68` | Solo marca; sin copy de producto. |
| Onboard 1 | `Onboard 1` `1:963` | Mensaje remplazo / no manejar ebrio. |
| Onboard 2 | `Onboard 2` `2185:2` | Riesgos: accidente, depósito, multas, cárcel. |
| Onboard 3 | `Onboard 3` `1:1994` | Económico, fácil, rápido; soporte 24×7. |
| Iniciar Sesión | `Iniciar Sesión` `2160:397` | Google + Continuar con Correo. |
| Correo | `Correo` `1:6240` | Pantalla completa, no tarjeta sobre mapa. |
| OTP | `Correo código OTP` `1:6337` | 6 celdas de dígito. |
| Setup | `Setup` `1:6391` | Nombres, apellido, correo (solo lectura). |
| Permisos | `Permisos` `1:6472` | Dos tarjetas explicativas. |
| Ubicación off | `Permisos ubicacion desactivada` `1:6528` | Ajustes + continuar. |

---

## Lenguaje visual (este flujo)

### Superficies

| Uso | Figma (medido) | Implementación app |
| --- | --- | --- |
| Lienzo de pantalla | `#F5F5F2` aprox. | `MOBILITY.canvas` `#F4F6F9` hasta alinear pixel a pixel. |
| Tarjeta / campo | `#FFFFFF` | `HERCOM_COLORS.surface` |
| Pozo ilustración onboard | Tinte azul claro | `HERCOM_COLORS.primarySoft` `#EEF4FE` |
| Borde | Hairline gris | `HERCOM_COLORS.border` `#E6E6E1` |

### Tipografía (Plus Jakarta Sans)

| Rol | Tamaño | Peso | Alineación |
| --- | --- | --- | --- |
| Título de pantalla | 28 | Bold | Onboard: centrado. Formularios (Correo, Setup, Permisos): izquierda. |
| Título ubicación off | 26 | Bold | Izquierda. |
| Cuerpo / subtítulo | 15 (17 en login card) | Regular | Onboard centrado; pasos auth izquierda. |
| Label de campo | ~13 | Medium | Sobre el input. |
| CTA | 15–17 | Semibold | Centrado en botón. |
| Omitir / Skip | 14 | Medium | Arriba derecha; color apoyo. |
| Link secundario | 14–15 | Medium | Azul marca. |

### CTA y controles

- Primario: alto **56**, radio **16**, texto blanco. En Figma el relleno del botón en Passenger auth ≈ `#3060DE`; en código se usa `HERCOM_COLORS.primary` `#0B70FE` hasta igualar export.
- Secundario (login): outline / fondo blanco, borde y texto azul — «Continuar con Correo».
- **Omitir** en onboard: texto discreto, sin caja.
- **Pager:** 3 puntos; activo alargado (≈22×8 px), inactivo 8×8.
- **Volver:** `chevron-back` 26 px, área 44×44 (pantallas Correo, OTP).

### Onboard

- Ilustración 3D en contenedor redondeado (radio tarjeta **20**), padding generoso.
- CTA al pie: «Siguiente» / «Comenzar» en la última diapositiva.
- Copy: siempre **remplazo** (una sola **e**).

### Correo y OTP

- Campo correo: alto 56, radio 16, borde `#E6E6E1`.
- OTP: **6 celdas** cuadradas; dígito grande (24); celda activa con borde/fondo tinte marca.

### Permisos

- Dos **tarjetas** blancas con icono en pozo circular (`primarySoft`).
- Título de ítem ~15.5 semibold; cuerpo 13 regular apoyo.
- CTA: «Permitir y continuar».

### Setup

- Mismos campos que Mi información en espíritu, pero solo nombres + apellido + correo bloqueado.
- Un CTA «Continuar» al pie fijo.

---

## Implementación en código (solo este flujo)

| Pieza | Ruta |
| --- | --- |
| Sin sesión | `apps/mobile/src/components/UnauthenticatedFlow.tsx` |
| Tras login | `apps/mobile/src/components/AuthenticatedClientGate.tsx` |
| Lienzo pasos auth | `apps/mobile/src/components/signIn/SignInStepScaffold.tsx` |
| Onboard | `apps/mobile/src/screens/auth/ClientOnboardingScreen.tsx` |
| Correo / OTP / Setup / Permisos | `apps/mobile/src/screens/auth/*.tsx` |
| Login congelado | `apps/mobile/src/screens/SignInScreen.tsx` |
| Ilustraciones | `apps/mobile/assets/images/onboarding/onboard-{1,2,3}-illus.png` |
| Flags locales | `apps/mobile/src/lib/clientSignInFlow.ts` |

**Backend:** `users.completeClientSetup` (Setup).

---

## Fidelidad 1:1 (iteración por frame)

| Frame | Estado |
| --- | --- |
| Onboard 1 `1:963` | En curso — [`Onboard1FigmaSlide.tsx`](../apps/mobile/src/screens/auth/onboard/Onboard1FigmaSlide.tsx) + [`passengerAuthFigma.ts`](../apps/mobile/src/constants/passengerAuthFigma.ts) |
| Onboard 2, 3, Correo, OTP, Setup, Permisos… | Pendiente (misma metodología: `get_design_context` + medidas + asset `node` exacto) |

Proceso por pantalla: screenshot Figma → medidas → export ilustración → implementación → tu OK → EAS update.

## Migración del resto de la app

1. Las pantallas **fuera** de esta lista mantienen Mobility / mapa histórico hasta touch 1×1.
2. Al migrar una pantalla: copiar **lienzo + título 28 + CTA 56 + tarjetas 20** de este flujo; no reutilizar onboard del kit Uber/Mobility genérico.
3. Checklist por pantalla: [mobility-design-system.md § Checklist](mobility-design-system.md#8-checklist-antes-de-merge).