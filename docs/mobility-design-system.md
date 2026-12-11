# Mobility design system

**Fuente única de verdad:** archivo Figma [mobility-ai-passangers](https://www.figma.com/design/mCHsNmfe5dLTEwci8pP4oM/mobility-ai-passangers?node-id=0-1) (`fileKey`: `mCHsNmfe5dLTEwci8pP4oM`).

**Alcance:** toda la app mobile. Canvas, bordes, texto, tarjetas, radios y comportamiento de navegación salen de aquí. El único acento interactivo del tema claro es el azul institucional `#0B70FE`.

## Preferencia visual vigente de producto

1. **Tema claro como experiencia por defecto:** canvas blanco suave/gris `#F7F8FA` o `MOBILITY.canvas`; superficies agrupadas blancas.
2. **Tarjetas compactas y semánticas:** radio 16–20, borde sutil, divisores internos; evitar listas sueltas sobre el canvas.
3. **Jerarquía sobria:** títulos centrados cuando son pantallas secundarias; texto `#111827`; secundarios `#6B7280`.
4. **Azul institucional como único acento:** switches activos, cámara, CTA y links de acción. No usar verde neón/lima.
5. **Contenido comercial auténtico:** reutilizar las fotografías y encuadres de `hercom.pe`; `resizeMode="cover"` y escala proporcional, sin reinterpretar la imagen.
6. **Acciones con verbos directos:** «Ir», «Guardar cambios», «Pedir un servicio». No mostrar nombres de proveedores externos como CTA cuando la intención del usuario es la acción.
7. **Menú lateral como centro de navegación:** perfil arriba; servicios agrupados; Soporte/Seguridad/Modo oscuro agrupados; cerrar sesión; **Síguenos siempre al final**.
8. **Mi información directa:** no hay pantalla Configuración intermedia. La tarjeta de perfil abre nombres, apellido paterno, apellido materno y correo; no hay campo «Usuario».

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
4. **Iconografía en “well”:** cuadrado **40×40**, radio **12**, fondo `#F2F2EF`; estados activos y acciones usan azul Hercom.
5. **Acento mobility:** azul `#0B70FE`. El verde lima del archivo Figma se reemplaza por azul institucional en producción.
6. **Navegación lateral agrupada:** tarjetas blancas, divisores y una jerarquía clara de cuenta → servicios → soporte/seguridad.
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
| `accent` | `#0B70FE` | Switch activo, cámara, CTA, estado seleccionado |
| `accentInk` | `#FFFFFF` | Texto/icono sobre azul |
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
| Acento de la referencia | `MOBILITY.accent` / `HERCOM_COLORS.primary` | Siempre azul institucional en producción |
| CTA primario | `HERCOM_COLORS.primary` `#0B70FE` | Guardar, continuar, pedir servicio, ir |
| Canvas Figma | `MOBILITY.canvas` | Pantallas cuenta pasajero |
| Canvas legado | `HERCOM_COLORS.canvas` | Mapa y operación chofer (servicio, lista, dinero) |
| Cuenta chofer | `MOBILITY` vía `ClientAccountUi.tsx` | Perfil, mis datos, cobro — misma piel que pasajero |

Una sola paleta. No introducir canvases, radios ni jerarquías paralelos.

---

## 5. Patrones de componente (implementación RN)

### 5.1 Héroe perfil

- Tarjeta blanca, borde `MOBILITY.border`, radio 20.
- Fila: avatar/foto, columna nombre + correo y chevron. La tarjeta completa abre Mi información.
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
| Menú lateral | `SideDrawer.tsx` | Estructura Settings adaptada a tarjetas claras |
| M-C06 Mi información | `ClientSettingsScreen.tsx` | Edit Profile adaptado: nombres, dos apellidos, correo |
| Chofer · Perfil / datos | `DriverProfileTab.tsx`, `DriverMyData.tsx` | Héroe compacto (foto derecha, lápiz → edición); filas con ícono vista previa |
| Chofer · Aviso cobro | `DriverOrdersUnavailableBar.tsx` | Mapa + perfil: «Pedidos no disponibles: complete datos» |
| Atención médica | `HelpFab.tsx` | Modal claro, centros en tarjetas y acción «Ir» |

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