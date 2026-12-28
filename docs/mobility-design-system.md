# Mobility design system

**Forma:** composición, ritmo, jerarquía, radios y CTAs del archivo Figma **HERCOM** (página Passenger). El kit Mobility genérico sigue como referencia histórica para pantallas **aún no migradas**.

**Marca y flujo:** Hercom. Azul institucional `#0B70FE`, lienzo `#F4F6F9`, Plus Jakarta Sans, copy **remplazo**, campos vacíos al pedir, Lima/Callao, ofertas y anticipo.

**Fuente de verdad en código:** `MOBILITY` y `HERCOM_COLORS` en `apps/mobile/src/constants/theme.ts`.  
**Mapa de pares:** [docs/mapa-hercom-kit.md](mapa-hercom-kit.md).  
**Flujo validado Inicio de sesión:** [docs/flujo-inicio-de-sesion.md](flujo-inicio-de-sesion.md) (onboard **después** del login, estilo inDriver / Yango).

No se copian flujos ajenos del kit: AI booking, Rent a car, City to city, login Apple/teléfono del kit, **onboard del kit** (el onboard propio está en la sección Figma `inicio de sesión`).

### Dos capas visuales (transición)

| Capa | Alcance | Regla |
| --- | --- | --- |
| **Passenger auth (validado)** | Splash, login, correo, OTP, onboard, setup, permisos | Seguir [flujo-inicio-de-sesion.md](flujo-inicio-de-sesion.md). Splash e Iniciar Sesión congelados. |
| **Resto de la app** | Home, pedido, viaje, cuenta, chofer… | Mobility histórico; se alinea **1×1** usando los mismos tokens cuando se rediseñe cada pantalla. |

En trabajos nuevos **solo dentro del flujo Inicio de sesión** se tocan las vistas ya cableadas; no mezclar el shell nuevo en otras pantallas sin migración explícita.

## Jerarquía de superficies

Tres niveles. No se introducen otros grises de fondo.

| Nivel | Token | Hex | Uso |
| --- | --- | --- | --- |
| Lienzo | `HERCOM_COLORS.canvas`, `MOBILITY.canvas`, `MOBILITY.well` | `#F4F6F9` | Pantallas con tarjetas y menú. Pozo de ícono. |
| Superficie elevada | `HERCOM_COLORS.surface`, `MOBILITY.surface` | `#FFFFFF` | Tarjetas, modales y bottom sheets. |
| Tinte de marca | `HERCOM_COLORS.primarySoft` | `#EEF4FE` | Badges, códigos, avatares y estados activos. |

## Preferencia visual

1. Tema claro. Sin interruptor de modo oscuro.
2. El único acento interactivo es `#0B70FE`. El lima del kit no entra.
3. Tarjeta radio 20, control 16, pozo 12, hoja 28. Borde `#E6E6E1`.
4. Títulos de pantalla 28. Pregunta de paso 28. Fila 15. Apoyo 13.
5. CTA alto 56, texto blanco, radio 16.
6. Header de pantalla secundaria: `chevron-back` 26, título centrado.
7. Barra inferior del cliente: Pedir, Servicios, Ayuda y Perfil. Preguntas frecuentes, Soporte y Seguridad viven en Ayuda. Cerrar sesión y **Síguenos** van en Perfil.
8. Mi información: nombres, apellido paterno, apellido materno y correo. Sin «Usuario».
9. Nada elegido por defecto en el pedido.

---

## 1. Tokens

| Token | Valor | Uso |
| --- | --- | --- |
| `canvas` | `#F4F6F9` | Lienzo |
| `ink` | `#0B0B0C` | Títulos |
| `muted` | `#5E6066` | Apoyo |
| `border` | `#E6E6E1` | Tarjeta y hairline |
| `well` | `#F4F6F9` | Icon well |
| `surface` | `#FFFFFF` | Tarjeta y hoja |
| `accent` | `#0B70FE` | CTA, switch, selección |
| `radius.card` | `20` | Tarjetas |
| `radius.control` | `16` | CTA y campos |
| `radius.well` | `12` | Icon tile |
| `radius.sheet` | `28` | Bottom sheet |
| `radius.avatar` | `30` | Avatar |
| `space.screen` | `20` | Margen horizontal |
| `space.section` | `20` | Entre bloques |
| `ctaHeight` | `56` | Alto mínimo del CTA |
| `type.headline` | `28` | Título de pantalla o pregunta |
| `type.title` | `22` | Título de bloque |
| `type.body` | `15` | Fila y cuerpo |
| `type.caption` | `13` | Sección y helper |
| `type.button` | `17` | CTA |

Tipografía: **Plus Jakarta Sans** (`POPPINS` es alias de esa familia).

---

## 2. Primitivos

### Mobility (pantallas operativas — migración gradual)

En `apps/mobile/src/components/mobility/`:

| Pieza | Archivo | Uso |
| --- | --- | --- |
| Header y volver | `MobilityHeader.tsx` | Pantalla secundaria y stack |
| Bottom sheet | `MobilitySheet.tsx` | Mapa + hoja |
| CTA | `MobilityCtaButton.tsx` | Primario y secundario |
| Tarjeta, fila, well | `MobilityCard.tsx` | Listas y cuenta |
| Campo De / A | `MobilityRouteField.tsx` | Pedido y confirmar |
| Empty / error | `MobilityEmpty.tsx` | Historial vacío y fallos |

### Passenger auth (flujo Inicio de sesión validado)

| Pieza | Archivo | Uso |
| --- | --- | --- |
| Lienzo paso a paso | `signIn/SignInStepScaffold.tsx` | Correo, OTP, Setup, Permisos, ubicación off |
| Onboard pager | `screens/auth/ClientOnboardingScreen.tsx` | Tres diapositivas post-login |
| Login (congelado) | `screens/SignInScreen.tsx` | Mapa + tarjeta; Google + correo externo |

Los shells antiguos (`uber/`, `tactical`) se sustituyen por Mobility o por el shell auth cuando la pantalla se migre. Un radio o un header distinto se corrige en el **primitivo**, no con estilos sueltos.

---

## 3. CTA

- Alto ≥ 56, fondo `#0B70FE`, texto blanco, radio 16.
- Puede llevar ícono blanco de la acción (`+` o flecha).
- Al presionar: opacidad ~0.85 y escala 0.98, más sombra suave.
- Secundario: fondo blanco, borde y letra `#0B70FE`.
- Cerrar sesión y cancelar: `#C2272D` sobre outline blanco.

---

## 4. Volver

Toda vista que se abre desde otra usa `chevron-back` de Ionicons, 26 px, tinta `#0B0B0C`, área 44×44. El atrás nativo hace lo mismo. No se usa texto ni `←` / `‹` como control.

---

## 5. Pedir un servicio

1. Dashboard. El recuadro dice «¿Dónde te llevará tu chofer para remplazo?».
2. Introduce tu ruta. Solo **De** y **A**. Continuar es la única salida. Fuera de Lima y Callao no se sigue.
3. Confirmar viaje. Fecha, hora, tiempo y para quién empiezan vacíos. **Buscar choferes** sigue apagado hasta completarlos.

Tarifa nocturna: `Tarifa nocturna; S/.{importe} x h`. Mientras falte fecha, hora o tiempo: «Elige la fecha, la hora y el tiempo».

Historial de servicios: solo terminados. Vacío: «Aún no tienes servicios en tu historial».

---

## 6. Hoja del viaje en curso

En el primer vistazo: estado, código, chofer, ruta y **Chat**. Chat no queda bajo el scroll. Anticipo en línea de tiempo. Ofertas en tarjetas; elegir abre «Elegir este chofer».

`ClientRoutePoint`: riel fijo, recojo verde, destino azul, mismo eje en cada fila.

---

## 7. Pedir / viaje / cuenta (sin cambiar hasta migración 1×1)

Las reglas de las secciones 5 y 6 siguen vigentes para pantallas **no** incluidas en [flujo-inicio-de-sesion.md](flujo-inicio-de-sesion.md). Al rediseñar una pantalla suelta, aplicar tokens de la sección 1 y el checklist de la sección 8.

---

## 8. Checklist antes de merge

**General**

- [ ] ¿Canvas `#F4F6F9` y borde `#E6E6E1`?
- [ ] ¿Primitivos Mobility o shell auth, sin `TACTICAL_*` ni `UBER_RADIUS`?
- [ ] ¿CTA `#0B70FE`, alto 56, texto blanco (o secundario blanco con borde azul)?
- [ ] ¿Volver con `chevron-back`?
- [ ] ¿Copy con **remplazo**, una e?

**Solo flujo Inicio de sesión**

- [ ] ¿Orden: login → onboard → setup → permisos (no onboard antes del login)?
- [ ] ¿Onboard: ilustración en pozo `primarySoft`, pager, Omitir, títulos 28?
- [ ] ¿Correo/OTP: pantalla completa en lienzo, OTP en 6 celdas?
- [ ] ¿Permisos: dos tarjetas con icon well + «Permitir y continuar»?
- [ ] ¿Splash e Iniciar Sesión intactos salvo cableado acordado?

**Pedido (cuando se toque esa pantalla)**

- [ ] En confirmar, ¿fecha, hora, tiempo y para quién vacíos?
