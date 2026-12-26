# Mobility design system

**Forma:** el Figma Mobility (composición, ritmo, jerarquía, radios, CTA, hoja, header, lista).  
**Marca y flujo:** Hercom. Azul `#0B70FE`, lienzo `#F4F6F9`, Plus Jakarta Sans, copy **remplazo**, campos vacíos al pedir, Lima/Callao, ofertas y anticipo.

**Fuente de verdad en código:** `MOBILITY` y `HERCOM_COLORS` en `apps/mobile/src/constants/theme.ts`.  
**Mapa de pares:** [docs/mapa-hercom-kit.md](mapa-hercom-kit.md).

No se copian flujos ajenos: AI booking, Rent a car, City to city, login Apple/teléfono/email, onboard del kit.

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

Un solo set para cliente y chofer, en `apps/mobile/src/components/mobility/`:

| Pieza | Archivo | Uso |
| --- | --- | --- |
| Header y volver | `MobilityHeader.tsx` | Pantalla secundaria y stack |
| Bottom sheet | `MobilitySheet.tsx` | Mapa + hoja |
| CTA | `MobilityCtaButton.tsx` | Primario y secundario |
| Tarjeta, fila, well | `MobilityCard.tsx` | Listas y cuenta |
| Campo De / A | `MobilityRouteField.tsx` | Pedido y confirmar |
| Empty / error | `MobilityEmpty.tsx` | Historial vacío y fallos |

Los shells antiguos (`uber/`, `tactical`) se sustituyen por estos primitivos. Un radio o un header distinto se corrige en el primitivo.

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

## 7. Checklist antes de merge

- [ ] ¿Canvas `#F4F6F9` y borde `#E6E6E1`?
- [ ] ¿Primitivos Mobility, sin `TACTICAL_*` ni `UBER_RADIUS`?
- [ ] ¿CTA `#0B70FE`, alto 56, texto blanco?
- [ ] ¿Volver con `chevron-back`?
- [ ] En confirmar, ¿fecha, hora, tiempo y para quién vacíos?
- [ ] ¿Copy con **remplazo**, una e?
