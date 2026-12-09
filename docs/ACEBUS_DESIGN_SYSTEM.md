# AceBus — sistema visual (referencia para Hercom)

**Fuente:** captura del shot [AceBus — Bus Booking App](https://dribbble.com/shots/19328968--AceBus-Bus-Booking-App) (Rizki Mulyawan), **tres pantallas:** búsqueda / home, lista de resultados, detalle.

**Propósito:** extraer **teoría de diseño** y **lenguaje visual** para pantallas pendientes de Hercom. **No** copiar flujos ni copy de reserva de buses.

**Alcance Hercom:** aplicar a vistas listadas en [docs/3 INVENTARIO DE VISTAS.md](3%20INVENTARIO%20DE%20VISTAS.md) §8 y al resto fuera del contenedor cliente-home. **Excluir por completo** `ClientDashboard.tsx` y piezas exclusivas del mapa + hoja «¿A dónde?» (§3.2 del inventario: `HomeRequestSheet`, `HomeScrollSheet`, `MapScreenLayout` en ese flujo, etc.). Modales y cuentas que se abren desde el drawer sí pueden seguir esta guía.

**Implementación:** tokens en `apps/mobile/src/constants/theme.ts` (`HERCOM_COLORS`, `TYPE`, `UBER_RADIUS`, `useAppTheme()`). La **marca** sigue siendo azul Hercom (`#0B70FE`); AceBus aporta **jerarquía, densidad y patrones**, no sustituye el acento institucional salvo CTAs secundarios «invertidos» (fondo oscuro tipo detalle).

---

## Resumen ejecutivo (las 3 pantallas)

| Pantalla | Rol en la teoría | Idea clave |
| --- | --- | --- |
| **1 — Inicio / formulario** | Una decisión por zona vertical | Poco ruido arriba: toggle → mensaje → promo opcional → **una tarjeta blanca** con todos los campos → **un CTA** ancho → navegación flotante abajo |
| **2 — Lista filtrada** | Cabecera oscura + cuerpo claro | El contexto (título, filtros, fecha) vive en **banda navy**; los ítems son **tarjetas blancas** sobre gris; el ojo va **precio → línea de tiempo → disponibilidad** |
| **3 — Detalle** | Héroe + metadatos + pestañas + pie fijo | Imagen/card superior, datos de contacto accionables, chips de atributos, **segmento** para modos de lectura, **barra inferior** precio + CTA |

---

## 1. Teoría del orden y la jerarquía

### 1.1 Capas de la vista (de atrás hacia adelante)

1. **Canvas** — gris muy claro, casi frío (`~#F0F2F5` en AceBus). No blanco puro a pantalla completa salvo detalle simple.
2. **Superficie primaria** — tarjetas blancas con radio grande; cada tarjeta = **un grupo semántico** (formulario, un resultado, bloque de contacto).
3. **Superficie de énfasis** — banda superior oscura (lista) o CTA sólido (formulario / pie de detalle).
4. **Cromo flotante** — tab bar con margen lateral e inferior; no pegada al borde del dispositivo.

En Hercom: `colors.base` / `HERCOM_COLORS.canvas` como canvas; `colors.surface` para tarjetas; reservar `headerBg` oscuro (`ANA.insigniaBlue` o `navyBlack`) solo donde AceBus usa navy (cabeceras de lista, no todo el app).

### 1.2 Orden vertical (qué va arriba vs abajo)

**Pantalla tipo formulario (pantalla 1):**

| Zona | Contenido | Prioridad |
| --- | --- | --- |
| Arriba | Control binario (segmented) + titular corto orientador | Contexto, no acción |
| Medio-alto | Banner promocional / aviso (opcional, color semántico suave) | Secundario, dismissible mentalmente |
| Centro | Tarjeta única con campos apilados y divisores internos | **Foco principal** |
| Debajo de tarjeta | Nada competidor con el CTA | Evitar segundo botón primario |
| Abajo fijo | CTA principal + (en otras apps) tab bar | Acción y navegación global |

**Pantalla tipo lista (pantalla 2):**

| Zona | Contenido |
| --- | --- |
| Banda superior (oscura) | Título de pantalla, **filtros en píldoras horizontales**, selector de fecha/período |
| Scroll | Lista de tarjetas con **gap** generoso entre ítems |
| Dentro de cada tarjeta | Fila 1: marca/logo + **precio o métrica principal** alineados en extremos |
| | Fila 2: **línea de tiempo horizontal** (inicio — duración — fin) |
| | Fila 3: etiquetas + estado positivo (disponibilidad) en color semántico |

**Pantalla tipo detalle (pantalla 3):**

| Zona | Contenido |
| --- | --- |
| App bar | Back + título específico (entidad, no genérico) |
| Héroe | Media o ilustración en card redondeada |
| Bloques | Dirección, teléfono con CTA inline, sección «Highlights» |
| Navegación secundaria | Tabs segmentados (contenido largo partido) |
| Pie fijo | Resumen monetario o estado + **un** CTA «Continue» |

### 1.3 Agrupación sin saturar

- **Un campo = una fila** con icono leading, label implícito en el valor, divisor hairline entre filas (no cajas dentro de cajas).
- **Listas:** una tarjeta por ítem; no tablas densas. Metadata secundaria en gris y tamaño menor.
- **Filtros:** scroll horizontal de chips; el activo invierte contraste (texto oscuro sobre píldora blanca sobre fondo oscuro).
- **Flujos limpios:** máximo **una acción primaria** visible; acciones secundarias como iconos, texto link o botón outline pequeño (ej. llamar).

### 1.4 Mapeo a Hercom (sin dashboard cliente)

| Patrón AceBus | Uso sugerido en Hercom |
| --- | --- |
| Tarjeta única de formulario | `DriverRegisterScreen`, `ClientIdentityForm`, `DriverWalletTopUpView`, `corporate-quote-form` |
| Lista + filtros en cabecera | `DriverRequestsTab`, `DriverChatsTab`, historial en drawer (fuera del mapa home) |
| Detalle + pie CTA | `ChecklistRecojoScreen`, `DriverWalletTopUpView`, modales tipo `TripSummaryModal`, `DriverOfferModal` |
| Timeline horizontal | Estados de servicio en tarjetas chofer, tracking en `LiveTripViewer` (landing) |
| Tab bar flotante | Ya existe `DriverTabBar`; alinear radios/márgenes a este lenguaje |

---

## 2. Teoría del color

### 2.1 Paleta AceBus (observada)

| Rol | AceBus (aprox.) | Uso |
| --- | --- | --- |
| Primario / CTA sólido | Navy `#0B0E21` – `#121528` | Botones «Search now», «Continue», tab activo relleno |
| Canvas | Gris frío `#EEF0F3` – `#F3F4F6` | Fondo detrás de tarjetas |
| Superficie | `#FFFFFF` | Tarjetas, píldoras activas sobre navy |
| Texto primario | Navy / casi negro `#0F172A` | Títulos, precios, horas |
| Texto secundario | Gris medio `#64748B` – `#94A3B8` | Subtítulos, estaciones, hints |
| Acento positivo | Menta `#5CC9A0` – `#6FD6AE` (fondos suaves) + verde texto `#15803D` | «Cheapest», cupos, disponible |
| Acento promocional | Menta en banner + badge oscuro | Avisos no críticos |
| Iconografía | Gris en campos; blanco sobre navy | Coherencia con texto del mismo nivel |

### 2.2 Contraste y legibilidad

- **CTA oscuro:** texto blanco o casi blanco; altura generosa (≥ 48–52 px lógicos).
- **Cabecera lista:** título blanco; chips inactivos blanco semitransparente o outline; chip activo blanco sólido + texto navy.
- **Tarjetas:** precio en **bold** mismo color que título; nunca gris para el dato que decide.
- **Estados:** positivo siempre con **par** fondo suave + texto saturado (no solo color de texto).

### 2.3 Traducción a tokens Hercom

No clonar el navy como color de marca. Usar esta tabla al maquetar:

| Rol AceBus | Token Hercom |
| --- | --- |
| CTA principal | `colors.accent` / `HERCOM_COLORS.primary`, texto `onAccent` o blanco si se adopta botón relleno azul |
| Superficie oscura (cabecera de lista, bloque de datos) | `BLUE_ROLES.contrast` — **nunca** en botones |
| Canvas | `HERCOM_COLORS.canvas` o `colors.surfaceSunken` |
| Tarjeta | `colors.surface` |
| Texto fuerte | `colors.textStrong` |
| Texto secundario | `colors.steel` / `HERCOM_COLORS.textMuted` |
| Borde / divisor | `HERCOM_COLORS.border`, `TACTICAL_BORDER_SOFT` |
| Éxito / disponible | `colors.success` + `HERCOM_COLORS.successSoft` |
| Banda datos (precio, saldo) | `dataBandBg` (`primarySoft`) + `dataBandText` |
| Advertencia | `warning` + `warningSoft` |

**Regla:** todo lo que se toca es `BLUE_ROLES.action` (`#0B70FE`). El navy (`BLUE_ROLES.contrast`) es solo superficie de lectura. AceBus usa navy en sus CTAs; Hercom no, para que haya un único azul de acción.

---

## 3. Teoría del peso visual

### 3.1 Tipografía

AceBus usa sans geométrica (similar a Inter / Poppins). Hercom ya usa **Inter** con escala grande (`TYPE`).

| Nivel | AceBus | Hercom sugerido |
| --- | --- | --- |
| Titular pantalla / precio | Bold 22–28 px | `TYPE.headline` / `TYPE.title` + `INTER.bold` |
| Valores clave (hora, monto) | Semibold–bold 17–20 px | `TYPE.bodyLg` + `INTER.semibold`, montos con `TABULAR` |
| Cuerpo / labels de campo | Regular–medium 15–17 px | `TYPE.body` + `INTER.medium` |
| Meta / caption | Regular 13–15 px gris | `TYPE.caption` + `INTER.regular`, color `steel` |
| Botón primario | Semibold 16–18 px | `TYPE.button` + `INTER.semibold` |

**Jerarquía:** diferenciar con **peso** antes que con muchos tamaños; un solo salto de tamaño por bloque (ej. precio +2 niveles respecto a la duración).

### 3.2 Geometría

| Token | AceBus | Hercom (`UBER_RADIUS` / `TACTICAL_RADIUS`) |
| --- | --- | --- |
| Tarjeta grande | 20–24 px | `UBER_RADIUS.card` (16) → **subir a 20** en pantallas nuevas si se busca paridad AceBus |
| Botón / CTA | Pill completo o 14–16 px | `UBER_RADIUS.button` o pill con `UBER_RADIUS.pill` |
| Bottom sheet / tab bar flotante | 28–32 px exterior | `UBER_RADIUS.sheet` (28) |
| Chips filtro | Pill | `UBER_RADIUS.pill` |
| Iconos en círculo (highlights) | Círculo + fondo gris muy suave | `surfaceSunken` + tamaño táctil 44–48 |

### 3.3 Bordes y elevación

- Preferir **borde 1 px** `border` o sombra muy difusa (`shadowOpacity` baja, `shadowRadius` 8–16) frente a sombras duras.
- Divisores **internos** en formularios: 1 px, ancho completo, color más suave que el borde exterior.
- La **banda navy** no lleva sombra; la separación con el listado es por **contraste de color**.

### 3.4 Espaciado y densidad

| Contexto | Padding / gap orientativo |
| --- | --- |
| Pantalla horizontal | 16–20 px |
| Interior de tarjeta | 16–20 px; filas de campo 14–16 px vertical |
| Entre tarjetas en lista | 12–16 px |
| Cabecera navy | 16 px lateral, 12 px entre fila de filtros y fecha |
| Pie fijo CTA | 12–16 px + safe area; contenido en fila (resumen \| botón) |

Hercom prioriza legibilidad para conductores: **no bajar** de `TYPE.caption` (17) en cuerpo interactivo aunque AceBus use 15 px en labels.

---

## 4. Patrones adaptables (más allá del boleto de bus)

### 4.1 Componentes abstractos

| Patrón | Estructura | Ejemplos Hercom |
| --- | --- | --- |
| **Segmented control** | 2 opciones en píldora contenedor gris/blanco | Tipo de viaje → tipo de recarga, «hoy / rango», lista mapa/lista |
| **Tarjeta formulario stacked** | Icono + valor + chevron; divisores | Registro chofer, identidad cliente, filtros admin compactos |
| **Banner semántico** | Fondo menta/verde suave + badge + una línea + CTA texto | Promociones wallet, aviso horario `ServiceScheduleNotice` fuera del home mapa |
| **Cabecera invertida** | Bloque oscuro con título claro + chips scroll | Lista solicitudes, ofertas, chats, vistas admin móviles si aplica |
| **Tarjeta ítem lista** | Header precio/métrica + cuerpo timeline o ruta + footer estado | `ServiceCard`, filas en `DriverRequestsTab`, tarjetas en `ServicesBoard` |
| **Timeline horizontal** | Punto/hora — línea punteada — duración — línea — llegada | Progreso de viaje, pasos checklist, estados en panel live |
| **Píldoras de atributo** | Icono en círculo + label corto | Equipamiento vehículo, tags de servicio, highlights en dossier chofer |
| **Tabs bajo detalle** | Segmento + panel | Detalle servicio admin: datos / pagos / chat |
| **Fila acción** | Label + valor + chevron o botón pill pequeño | «Ver detalles», configuración payout, filas en ajustes |
| **Pie dual** | Izq: monto o estado; der: CTA ancho | Recarga MP, confirmar oferta, continuar checklist |
| **Tab bar flotante** | Isla blanca, sombra suave, ítem activo relleno oscuro o acento | `DriverTabBar` |

### 4.2 Estados interactivos

| Estado | Tratamiento visual |
| --- | --- |
| **Activo / seleccionado** | Fondo sólido invertido (blanco sobre navy, o `primarySoft` + borde `accent`) |
| **Disponible / éxito** | Texto `success`; opcional chip con `successSoft` |
| **Secundario / no seleccionado** | Texto `steel`, sin relleno, o outline 1 px |
| **Deshabilitado** | Opacidad ~0.45, sin sombra, sin cambio de color de marca |
| **Cargando** | Skeleton en tarjetas o spinner en CTA; no bloquear toda la cabecera oscura |

### 4.3 Qué no importar de AceBus

- Copy, rutas, campos «From/To/Passengers», logos de operadores de bus.
- Flujo de comparación de precios como eje del producto (Hercom es servicio + oferta chofer).
- Sustituir el mapa-first del cliente; esta guía **no aplica** al dashboard cliente.

---

## 5. Checklist al implementar una pantalla pendiente

1. ¿Fondo canvas gris y contenido en **tarjetas blancas**?
2. ¿Un solo CTA primario (azul Hercom o navy solo en pie de detalle)?
3. ¿Jerarquía clara: métrica principal arriba-derecha o primera línea bold?
4. ¿Texto secundario solo en `steel`, sin competir con montos?
5. ¿Radios ≥ 16 en tarjetas y CTAs tipo pill?
6. ¿Listas con **filtros en cabecera** si hay > ~8 ítems o categorías?
7. ¿Estados positivos con par fondo + texto?
8. ¿`TABULAR` en dinero y horas?
9. ¿Archivo tocado está **fuera** de `ClientDashboard` y §3.2 del inventario?

---

## 6. Tokens implementados (fuente de verdad)

Todo vive en [theme.ts](../apps/mobile/src/constants/theme.ts). Pantalla nueva = solo estos tokens; ningún hex suelto.

| Token | Valor | Uso |
| --- | --- | --- |
| `BLUE_ROLES.action` | `#0B70FE` | CTA, flechas, punto de recojo, punto GPS, iconos de atajo |
| `BLUE_ROLES.actionPressed` | `#0959CC` | Estado presionado de CTA |
| `BLUE_ROLES.actionSoft` | `#E8F2FF` | Fondo de elemento seleccionado |
| `BLUE_ROLES.contrast` | `#0F1E3A` | Superficie oscura de datos (estadísticas), no interactiva |
| `BLUE_ROLES.onContrast` / `onContrastMuted` | blanco / blanco 72 % | Textos sobre `contrast` |
| `ALERT_SCALE.caution` | ámbar `#D97706` (sólido) | Severidad 1 |
| `ALERT_SCALE.warning` | naranja `#EA580C` | Severidad 2 |
| `ALERT_SCALE.danger` | rojo `#DC2626` | Severidad 3 |
| `ALERT_SCALE.critical` | carmesí `#BE123C` | Severidad 4 |
| `HERCOM_COLORS.borderStrong` | `#CBD5E1` | Conectores, bordes de atajos |
| `HERCOM_COLORS.iconMuted` | `#94A3B8` | Marcadores neutros |
| `RADIUS` | sheet 28 · card 20 · tile 14 · control 14 · pill 999 | Radios por tipo de superficie |
| `ELEVATION.card` / `.control` | sombra suave / marcada | Tarjetas / controles sobre mapa |
| `ICON.stroke` | 1.75 px absoluto | Grosor único de iconos |
| `ICON.size` | sm 16 · md 20 · lg 24 | Tamaños de icono |

Cada `ALERT_SCALE[level]` trae `surface`, `border`, `text`, `solid` y `onSolid`. El patrón de tarjeta de alerta es: fondo `surface`, borde `border`, insignia circular `solid` con el icono en `onSolid` y el texto en `text`.

**Iconos:** una sola familia, Lucide (`lucide-react-native`), a través de [AppIcon.tsx](../apps/mobile/src/components/icons/AppIcon.tsx). `DrawerIcon` y los `*Glyph` de `RouteIcons` ya delegan en Lucide, así que el código existente no cambia. No importar `@expo/vector-icons` ni dibujar SVG de iconos a mano.

**Controles sobre mapa:** [FloatingCircleButton.tsx](../apps/mobile/src/components/uber/FloatingCircleButton.tsx), de 48 px con borde hairline y `ELEVATION.control`. [MapScreenLayout.tsx](../apps/mobile/src/components/uber/MapScreenLayout.tsx) añade un velo blanco superior cuando hay `topOverlay`.

---

## 7. Referencias cruzadas

- Vistas y estado «pendiente»: [3 INVENTARIO DE VISTAS.md](3%20INVENTARIO%20DE%20VISTAS.md) §8
- Tokens código: `apps/mobile/src/constants/theme.ts`
- Captura local de análisis: `assets/acebus-*.jpg` (raíz del workspace Cursor del proyecto)

*Documento generado para uso interno de maquetación; revisar si el shot en Dribbble se actualiza.*