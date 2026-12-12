# Mobility design system

**Fuente de verdad:** `MOBILITY` y `HERCOM_COLORS` en `apps/mobile/src/constants/theme.ts`, y este documento. Mandan sobre cualquier referencia externa heredada.

**Alcance:** toda la app mobile. Lienzo, superficies, bordes, texto, tarjetas, radios y navegación salen de aquí. El único acento interactivo del tema claro es el azul institucional `#0B70FE`.

## Jerarquía de superficies

Tres niveles. No se introducen otros grises de fondo.

| Nivel | Token | Hex | Uso |
| --- | --- | --- | --- |
| Lienzo | `HERCOM_COLORS.canvas`, `MOBILITY.canvas`, `MOBILITY.well`, `HERCOM_COLORS.surfaceMuted` | `#F4F6F9` | Pantallas con tarjetas y menú lateral. Pozo de ícono sobre tarjeta blanca. |
| Superficie elevada | `HERCOM_COLORS.surface`, `MOBILITY.surface` | `#FFFFFF` | Tarjetas, modales y bottom sheets. |
| Tinte de marca | `HERCOM_COLORS.primarySoft`, `BLUE_ROLES.actionSoft` | `#EEF4FE` | Badges, códigos, avatares y estados activos. |

## Preferencia visual vigente de producto

1. **Tema claro como experiencia por defecto:** lienzo `#F4F6F9`; tarjetas y hojas en blanco.
2. **Tarjetas compactas y semánticas:** radio de tarjeta `MOBILITY.radius.card` (20), borde `#E6E6E1`, divisores internos. Control 16, pozo de ícono 12. Evitar listas sueltas sobre el lienzo.
3. **Jerarquía sobria:** títulos centrados cuando son pantallas secundarias; texto `#0B0B0C`; secundarios `#5E6066`.
4. **Azul institucional como único acento:** switches activos, cámara, CTA y links de acción. No usar verde neón/lima.
5. **Contenido comercial auténtico:** reutilizar las fotografías y encuadres de `hercom.pe`; `resizeMode="cover"` y escala proporcional, sin reinterpretar la imagen.
6. **Acciones con verbos directos:** «Ir», «Guardar cambios», «Pedir un servicio». No mostrar nombres de proveedores externos como CTA cuando la intención del usuario es la acción.
7. **Menú lateral como centro de navegación:** perfil arriba; servicios agrupados; Soporte/Seguridad/Modo oscuro agrupados; cerrar sesión; **Síguenos siempre al final**.
8. **Mi información directa:** no hay pantalla Configuración intermedia. La tarjeta de perfil abre nombres, apellido paterno, apellido materno y correo; no hay campo «Usuario».

---

## 1. Principios

1. **Lienzo helado, tarjeta blanca:** fondo `#F4F6F9` detrás de tarjetas; profundidad por **borde** `#E6E6E1` + blanco, no por un segundo gris.
2. **Una tarjeta = un grupo semántico** con radio **20 px**, padding **14–16 px**, divisores **1 px** `#E6E6E1` entre filas.
3. **Jerarquía en tres niveles de texto:** título de pantalla (28 px extrabold), etiqueta de sección (13 px bold muted), fila (título 14.5 px bold + subtítulo 12.5 px regular).
4. **Iconografía en “well”:** cuadrado **40×40**, radio **12**, fondo `#F4F6F9`. Badges y estados activos usan el tinte `#EEF4FE`; la acción usa azul Hercom.
5. **Acento mobility:** azul `#0B70FE`. No usar verde lima.
6. **Navegación lateral agrupada:** tarjetas blancas, divisores y una jerarquía clara de cuenta → servicios → soporte/seguridad.
7. **Estados:** badge verificado fondo `#E7F6EC`, texto `#15803D`; destructivo (sign out) `#C2272D` sobre botón outline blanco.

Evitar pantallas “planas”: si solo hay texto en filas sin icon well, título de sección o borde de tarjeta, **no** cumple este sistema.

---

## 2. Tokens Mobility

En código: `MOBILITY` en `apps/mobile/src/constants/theme.ts`.

| Token | Hex / valor | Uso |
| --- | --- | --- |
| `canvas` | `#F4F6F9` | Lienzo de pantallas con tarjetas y menú |
| `ink` | `#0B0B0C` | Títulos, valores primarios |
| `muted` | `#5E6066` | Subtítulos, sección, helper |
| `border` | `#E6E6E1` | Borde de tarjeta y hairlines. El riel de ruta usa `HERCOM_COLORS.borderStrong` (`#CBD5E1`), no este borde |
| `well` | `#F4F6F9` | Fondo del icono; mismo lienzo, no un gris aparte |
| `surface` | `#FFFFFF` | Tarjetas, modales y bottom sheets |
| `accent` | `#0B70FE` | Switch activo, cámara, CTA, estado seleccionado |
| `accentInk` | `#FFFFFF` | Texto/icono sobre azul |
| `successSoft` | `#E7F6EC` | Chip verificado |
| `success` | `#15803D` | Texto chip |
| `danger` | `#C2272D` | Sign out |
| `radius.card` | `20` | Tarjetas |
| `radius.well` | `12` | Icon tile |
| `radius.control` | `16` | Botones secundarios |
| `radius.avatar` | `30` | Avatar 60 px |
| `space.screen` | `20` | Margen horizontal |
| `space.section` | `20` | Entre bloques |
| `space.row` | `12` | Padding vertical fila |

### Tipografía

En la app: **Poppins** (`POPPINS` en `theme.ts`).

| Peso | RN |
| --- | --- |
| ExtraBold 28 / 18 | `POPPINS.bold` + tamaño objetivo |
| Bold 14.5 / 13 | `POPPINS.semibold` |
| Regular 12.5 / 15 | `POPPINS.regular` |

Para paridad visual con nombres largos: permitir **2–4 líneas** en nombre y apellidos; no truncar a una línea.

---

## 3. Dónde aplica cada token

| Token | Uso | Regla |
| --- | --- | --- |
| `MOBILITY.accent` / `HERCOM_COLORS.primary` | Acento | Siempre azul institucional |
| `HERCOM_COLORS.primary` `#0B70FE` | CTA primario | Guardar, continuar, pedir servicio, ir |
| `MOBILITY.canvas` / `HERCOM_COLORS.canvas` | Lienzo | Pantallas con tarjetas, cuenta y menú. Un solo valor: `#F4F6F9` |
| `HERCOM_COLORS.mapFallback` | Mapa | Relleno del mapa mientras carga. No es un segundo lienzo de interfaz |
| `MOBILITY` vía `ClientAccountUi.tsx` | Cuenta chofer | Perfil, mis datos, cobro — misma piel que pasajero |

Una sola paleta. No introducir canvases, radios ni jerarquías paralelos.

---

## 4. Patrones de componente (implementación RN)

### 4.1 Héroe perfil

- Tarjeta blanca, borde `MOBILITY.border`, radio 20.
- Fila: avatar/foto, columna nombre + correo y chevron. La tarjeta completa abre Mi información.
- Sin chip “completa identidad” salvo estado **verificado** explícito (chip verde).

### 4.2 Sección + lista

- Label sección: 13 bold, `MOBILITY.muted`, padding horizontal 4, top 20.
- Tarjeta lista: filas con gap 12, icon well 40, chevron 18, divisor interno.

### 4.3 CTA

- Primario Hercom: altura ≥ 52, `HERCOM_COLORS.primary` `#0B70FE`, texto blanco.
- Secundario / sign out: outline blanco + texto danger.

### 4.4 Vista → código (Hercom hoy)

| Vista | Archivo | Notas |
| --- | --- | --- |
| Menú lateral | `SideDrawer.tsx` | Tarjetas claras |
| M-C06 Mi información | `ClientSettingsScreen.tsx` | Nombres, dos apellidos, correo |
| Chofer · Perfil / datos | `DriverProfileTab.tsx`, `DriverMyData.tsx` | Héroe compacto (foto derecha, lápiz → edición); filas con ícono vista previa |
| Chofer · Aviso cobro | `DriverOrdersUnavailableBar.tsx` | Mapa + perfil: «Pedidos no disponibles: complete datos» |
| Atención médica | `HelpFab.tsx` | Modal claro, centros en tarjetas y acción «Ir» |

### 4.5 Tus viajes

Pantalla de lista cuando el cliente tiene más de un servicio activo (`ClientDashboard.tsx`).

- Lienzo `HERCOM_COLORS.canvas`. Cada viaje es tarjeta blanca, radio `MOBILITY.radius.card`, borde `HERCOM_COLORS.border`.
- El estado va en píldora: fondo `HERCOM_COLORS.primarySoft`, texto `HERCOM_COLORS.primary`.
- La ruta usa `ClientRoutePoint`. Recojo: `HERCOM_COLORS.success`. Destino: `HERCOM_COLORS.primary`. Sin hex sueltos.
- «Pedir otro servicio» queda fijo al pie, fuera del scroll, con `paddingBottom` del área segura (`insets.bottom + 12`). La lista scrollea encima y el último viaje se lee entero.

---

## 5. Checklist antes de merge UI pasajero

- [ ] ¿Canvas `MOBILITY.canvas` y bordes `MOBILITY.border`?
- [ ] ¿Filas con icon well de 40 px donde hay ícono de navegación?
- [ ] ¿La pantalla usa `MOBILITY` / `HERCOM_COLORS`, sin paleta paralela?
- [ ] ¿CTA de acción con `HERCOM_COLORS.primary`?

---

## 6. Mantenimiento

Al cambiar tokens, actualizar la tabla de la sección 2 y `MOBILITY` en `theme.ts`.