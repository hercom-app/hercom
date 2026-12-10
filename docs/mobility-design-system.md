# Mobility design system

**Fuente única de verdad:** archivo Figma [mobility-ai-passangers](https://www.figma.com/design/mCHsNmfe5dLTEwci8pP4oM/mobility-ai-passangers?node-id=0-1) (`fileKey`: `mCHsNmfe5dLTEwci8pP4oM`).

**Alcance:** toda la app mobile en tema claro. Canvas, bordes, texto, tarjetas y radios salen de aquí. El azul `#0B70FE` es solo el CTA de acción Hercom. El lima `#CBFD3D` es acento de producto (avatar, highlights), no un segundo sistema.

---

## 1. Flujo para agentes y diseño (Figma MCP)

Antes de maquetar o rediseñar una vista pasajero:

1. `create_session` con `fileKey` `mCHsNmfe5dLTEwci8pP4oM` y descripción corta de la tarea.
2. Localizar el frame en la página **Passenger** (`0:1`) o la sección **Account** (p. ej. `Profile` → node `5:22039`).
3. `get_design_context` + screenshot del **mismo** `nodeId` (skill `figma-design-to-code`).
4. `search_design_system` solo con componentes/estilos ya identificados en el frame (batch de `queries`).
5. Implementar en React Native adaptando layout (no copiar Tailwind del MCP literalmente).

**Nodos de referencia (inventario vivo en Figma):**

| Pantalla / patrón | Node ID | Notas |
| --- | --- | --- |
| Profile (cuenta) | `5:22039` | Héroe avatar + filas con icon well + secciones Account / Travel / App |
| Account (sección) | `5:22841` | Variantes del flujo cuenta |
| Verify identity (copy) | `5:21248` | Tono helper, no bloquea pedir viaje |
| Passenger canvas | `0:1` | Flujos ride / city / chauffeur |

---

## 2. Principios (extraídos del Figma)

1. **Canvas cálido, no blanco plano:** fondo `#F5F5F2` detrás de tarjetas; profundidad por **borde** `#E6E6E1` + blanco, no solo sombra gris genérica.
2. **Una tarjeta = un grupo semántico** con radio **20 px**, padding **14–16 px**, divisores **1 px** `#E6E6E1` entre filas.
3. **Jerarquía en tres niveles:** título de pantalla (28 px extrabold), etiqueta de sección (13 px bold muted), fila (título 14.5 px bold + subtítulo 12.5 px regular).
4. **Iconografía en “well”:** cuadrado **40×40**, radio **12**, fondo `#F2F2EF`; fila destacada / IA puede usar well `#CBFD3D`.
5. **Acento mobility:** lima `#CBFD3D` para avatar inicial, FAB asistente y highlights de producto IA — **no** confundir con el azul de marca en CTAs de acción Hercom (ver §4).
6. **Nav inferior flotante:** barra `#0B0B0C`, radio **24**, sombra marcada; activo con punto lima (pasajero completo; en drawer Hercom solo tomar radios y contraste como referencia).
7. **Estados:** badge verificado fondo `#E7F6EC`, texto `#15803D`; destructivo (sign out) `#C2272D` sobre botón outline blanco.

Evitar pantallas “planas”: si solo hay texto en filas sin icon well, título de sección o borde de tarjeta, **no** cumple este sistema.

---

## 3. Tokens Mobility (Figma → código)

Valores medidos en `Profile` y frames Passenger. En código: `MOBILITY` en `apps/mobile/src/constants/theme.ts`.

| Token | Hex / valor | Uso |
| --- | --- | --- |
| `canvas` | `#F5F5F2` | Fondo de pantalla cuenta / formularios |
| `ink` | `#0B0B0C` | Títulos, valores primarios |
| `muted` | `#5E6066` | Subtítulos, sección, helper |
| `border` | `#E6E6E1` | Borde tarjeta y hairlines |
| `well` | `#F2F2EF` | Fondo icono / botón edit secundario |
| `surface` | `#FFFFFF` | Tarjetas y botones outline |
| `accent` | `#CBFD3D` | Avatar, IA, filas destacadas |
| `accentInk` | `#0B0B0C` | Texto sobre lima |
| `successSoft` | `#E7F6EC` | Chip verificado |
| `success` | `#15803D` | Texto chip |
| `danger` | `#C2272D` | Sign out |
| `radius.card` | `20` | Contenedores |
| `radius.well` | `12` | Icon tile |
| `radius.control` | `16` | Botones secundarios |
| `radius.avatar` | `30` | Avatar 60 px |
| `space.screen` | `20` | Margen horizontal |
| `space.section` | `20` | Entre bloques |
| `space.row` | `12` | Padding vertical fila |

### Tipografía (Figma)

Familia en archivo: **Plus Jakarta Sans**. En app hoy: **Poppins** (`POPPINS` en `theme.ts`). Mapear pesos:

| Figma | RN |
| --- | --- |
| ExtraBold 28 / 18 | `POPPINS.bold` + tamaño objetivo |
| Bold 14.5 / 13 | `POPPINS.semibold` |
| Regular 12.5 / 15 | `POPPINS.regular` |

Para paridad visual con nombres largos: permitir **2–4 líneas** en nombre y apellidos; no truncar a una línea.

---

## 4. Traducción Hercom (solo donde el producto lo exige)

| Figma (mobility) | Hercom producción | Regla |
| --- | --- | --- |
| Lima `#CBFD3D` | `MOBILITY.accent` | IA, avatar, énfasis no-CTA |
| CTA primario en flujos Hercom | `HERCOM_COLORS.primary` `#0B70FE` | Guardar, continuar, pedir servicio |
| Canvas Figma | `MOBILITY.canvas` | Pantallas cuenta pasajero |
| Canvas legado | `HERCOM_COLORS.canvas` | Mapa, chofer, táctico |

Una sola paleta. No introducir canvases, radios ni jerarquías paralelos.

---

## 5. Patrones de componente (implementación RN)

### 5.1 Héroe perfil

- Tarjeta blanca, borde `MOBILITY.border`, radio 20.
- Fila: avatar 60 (foto o iniciales sobre `MOBILITY.accent`), columna nombre + email + teléfono, botón edit 40 en `MOBILITY.well`.
- Sin chip “completa identidad” salvo estado **verificado** explícito (chip verde Figma).

### 5.2 Sección + lista

- Label sección: 13 bold, `MOBILITY.muted`, padding horizontal 4, top 20.
- Tarjeta lista: filas con gap 12, icon well 40, chevron 18, divisor interno.

### 5.3 CTA

- Primario Hercom: altura ≥ 52, `HERCOM_COLORS.primary`, texto blanco.
- Secundario / sign out: estilo Figma (outline blanco + texto danger).

### 5.4 Vista → código (Hercom hoy)

| Vista doc | Archivo | Frame Figma objetivo |
| --- | --- | --- |
| M-C06 Mi información | `ClientAccountUi.tsx`, `ClientIdentityForm.tsx` | `5:22039` (adaptar copy ES y campos DNI/selfie) |

---

## 6. Checklist antes de merge UI pasajero

- [ ] ¿`get_design_context` del node acordado en Figma?
- [ ] ¿Canvas `MOBILITY.canvas` y bordes `MOBILITY.border`?
- [ ] ¿Filas con icon well donde el Figma los tiene?
- [ ] ¿La pantalla usa `MOBILITY` / `HERCOM_COLORS` alineados, sin paleta paralela?
- [ ] ¿CTA acción con `HERCOM_COLORS.primary`?

---

## 7. Mantenimiento

Al cambiar tokens o componentes en Figma, actualizar esta tabla §3 y `MOBILITY` en `theme.ts`. Subir captura o enlace `node-id` en la ficha de vista bajo `docs/vistas/`.