# M-C01 — Cliente: home «pedir servicio» (mapa + hoja)

**Cuándo aplica:** `menuSection === "ciudad"`, `flowStep === "compose"`, sin búsqueda de dirección activa, sin viaje activo seleccionado en mapa.

| Rol | Enlace (Ctrl+clic) |
| --- | --- |
| Orquestador | [ClientDashboard.tsx](../../apps/mobile/src/screens/ClientDashboard.tsx) |
| Layout mapa | [MapScreenLayout.tsx](../../apps/mobile/src/components/uber/MapScreenLayout.tsx) |
| Hoja inferior | [HomeRequestSheet.tsx](../../apps/mobile/src/components/request/HomeRequestSheet.tsx) |
| Inventario §3.2 | [3 INVENTARIO DE VISTAS.md §3.2](../3%20INVENTARIO%20DE%20VISTAS.md) |

---

## Plano de pantalla

Lee de **arriba hacia abajo**. El celular tiene **dos zonas**: mapa (arriba) y hoja blanca (abajo). Los IDs son los de la tabla.

### 1. Al abrir (lo que se ve sin scrollear)

```text
┌─────────────────────────────────────────┐
│                 CELULAR                 │
│                                         │
│   ┌─────┐                     ┌─────┐   │
│   │ E05 │                     │ E06 │   │
│   │ menú│                     │auxilio  │
│   └─────┘                     └─────┘   │
│           (E04 = esa fila)              │
│                                         │
│                                         │
│              E01  MAPA                  │
│                                         │
│                  ●                      │
│                E03 GPS                  │
│                                         │
│                                         │
│  ╭───────────────────────────────────╮  │
│  │           E07  HOJA               │  │
│  │                                   │  │
│  │   ┌───────────────────────────┐   │  │
│  │   │        E08  CARD          │   │  │
│  │   │                           │   │  │
│  │   │  ● E09   Punto de recojo  │   │  │
│  │   │          E10  dirección > │   │  │
│  │   │  |                        │   │  │
│  │   │  o   [ E11  ¿Dónde...? ]  │   │  │
│  │   │                    [E12→] │   │  │
│  │   │                           │   │  │
│  │   │  [Casa] [Fav 1] [Fav 2] [⋯]│   │  │
│  │   │   E13     E14     E15   E16│   │  │
│  │   └───────────────────────────┘   │  │
│  ╰───────────────────────────────────╯  │
└─────────────────────────────────────────┘
```

| Zona | Qué hay | IDs |
| --- | --- | --- |
| Esquina **izq. arriba** | Botón hamburguesa | **E05** |
| Esquina **der. arriba** | Botón escudo / auxilio | **E06** |
| **Fondo** de toda la pantalla | Mapa | **E01** |
| **Centro** del mapa | Punto de tu ubicación | **E03** |
| **Tercio de abajo** | Panel blanco que se desliza | **E07** |
| **Dentro** de la hoja | Card de pedir viaje | **E08** |

E02 (velo «Estamos cargando») cubre el mapa **solo** mientras arranca. No está dibujado porque no es el estado normal.

### 2. Zoom del card E08 (dentro de la hoja)

Una sola tarjeta. Cuatro filas:

```text
┌──────────────────────────────────────┐
│ E08                                  │
│                                      │
│   ●  Punto de recojo                 │
│  E09 E10  Tu ubicación actual    >   │
│   |                                  │
│   o  ┌─────────────────────┐ ┌────┐  │
│      │ E11  ¿Dónde te      │ │E12 │  │
│      │      llevará...?    │ │ →  │  │
│      └─────────────────────┘ └────┘  │
│                                      │
│   ┌──────┐ ┌──────┐ ┌──────┐ ┌────┐  │
│   │ Casa │ │Fav 1 │ │Fav 2 │ │ ⋯  │  │
│   │ E13  │ │ E14  │ │ E15  │ │E16 │  │
│   └──────┘ └──────┘ └──────┘ └────┘  │
└──────────────────────────────────────┘
```

| Fila | IDs | Acción |
| --- | --- | --- |
| Recojo | E09 + E10 | Cambia el origen |
| Destino | E11 + E12 | Abre búsqueda |
| Atajos | E13 E14 E15 E16 | Casa, 2 favoritos, más lugares |

### 3. Con el dedo hacia arriba (hoja expandida)

El mapa **E01** queda casi cubierto. El card **E08** se queda arriba; **abajo** aparecen dos secciones más.

```text
┌─────────────────────────────────────────┐
│   E05 menú                    E06 aux.  │
│   (mapa E01 casi tapado)                │
│  ╭───────────────────────────────────╮  │
│  │ E07  HOJA  (ahora alta)           │  │
│  │                                   │  │
│  │   [ E08  mismo card de arriba ]   │  │
│  │                                   │  │
│  │   E17  Nuestros servicios         │  │
│  │   ┌────┐  ┌────┐  ┌────┐   →      │  │
│  │   │card│  │card│  │card│  E18     │  │
│  │   └────┘  └────┘  └────┘          │  │
│  │                                   │  │
│  │   E19  Cuidamos de ti y tu familia│  │
│  │   ┌─────────────────────────────┐ │  │
│  │   │ E20  rojo · azul+consec.   │ │  │
│  │   └─────────────────────────────┘ │  │
│  ╰───────────────────────────────────╯  │
└─────────────────────────────────────────┘
```

### Orden de capas (quién tapa a quién)

```text
  atrás  E01 mapa
           E02 velo (solo al cargar)
           E03 punto GPS
           E04 fila  →  E05 menú | E06 auxilio
  frente E07 hoja  →  E08 card  →  E17…E20 al scrollear
```

---

## Arquitectura React Native / Expo (cómo está armada M-C01)

Esta sección es para hablar con propiedad: **no hay un “dashboard” que reemplace al mapa**. Hay **una sola pantalla** (`ClientDashboard`) con **varias capas hermanas** apiladas en el mismo contenedor. El mapa ocupa el fondo; la “hoja” del cliente es **otra capa encima**, anclada abajo.

### 1. Árbol de vistas (qué es qué en RN)

En React Native todo es un **árbol de `View`** (más hijos nativos). Reglas que aplican aquí:

| Concepto | En M-C01 |
| --- | --- |
| **Orden de hermanos** | Los hijos que se dibujan **después** en el JSX quedan **encima** (mismo nivel, sin `zIndex`). |
| **`position: 'absolute'`** | Sacan el nodo del flujo normal y lo posicionan respecto al padre. El mapa sigue existiendo debajo; no se “quita”. |
| **`zIndex` / `z-10`, `z-20`** | Desempate explícito: hoja (`z-20`) por encima de barra superior (`z-10`). |
| **`pointerEvents`** | Quién recibe el dedo. `box-none` = la capa no se come toques; solo sus hijos sí. `none` = transparente al tacto (el velo superior). |
| **`flex: 1`** | El contenedor raíz de la pantalla llena el safe area; el `MapView` con `style={{ flex: 1 }}` llena ese hueco. |

Orquestación en código: [ClientDashboard.tsx](../../apps/mobile/src/screens/ClientDashboard.tsx) (rama `flowStep === "compose"`) → [MapScreenLayout.tsx](../../apps/mobile/src/components/uber/MapScreenLayout.tsx) → [HomeRequestSheet.tsx](../../apps/mobile/src/components/request/HomeRequestSheet.tsx) → [HomeScrollSheet.tsx](../../apps/mobile/src/components/request/HomeScrollSheet.tsx).

### 2. Las cuatro ranuras de `MapScreenLayout`

`MapScreenLayout` es un **patrón Uber**: un contenedor `flex-1` con fondo `mapFallback` y cuatro props:

```text
┌─ View flex-1 (mapFallback) ─────────────────────────────┐
│  [1] map          → MapView flex-1 (capa base, E01)       │
│  [2] mapOverlay   → absolute inset-0, box-none (E02…)    │
│  [3] topOverlay   → absolute top z-10 + TopScrim (E04–06) │
│  [4] bottomSheet  → absolute bottom z-20, box-none (E07)   │
└───────────────────────────────────────────────────────────┘
```

- **`map`**: [react-native-maps](https://github.com/react-native-maps/react-native-maps) `MapView`. En Android usa `PROVIDER_GOOGLE`. Es una **vista nativa** (no es HTML); Expo la enlaza vía el dev client / build nativo.
- **`topOverlay`**: menú y auxilio; el **velo** (`TopScrim`) es SVG con `pointerEvents="none"` para legibilidad sin bloquear el mapa.
- **`bottomSheet`**: nombre histórico; **no** usamos `@gorhom/bottom-sheet` en el home. Es `HomeRequestSheet` dentro de un `View` absoluto abajo.

El `mapPadding` del `MapView` deja hueco arriba (barra) y abajo (`homePanelCollapsedHeight + 8`) para que el pin y la cámara no queden tapados por la hoja **colapsada**.

### 3. Qué es “la hoja” en realidad (`HomeScrollSheet`)

**E07 no es un segundo scroll independiente del mapa.** Es un truco en un solo `ScrollView`:

1. Contenedor exterior: `Animated.View` blanco con altura `fullHeight` y `transform: translateY`.
2. Dentro: `Animated.ScrollView` con contenido más alto que la pantalla.
3. El mismo `scrollY` mueve **dos cosas a la vez** (interpolación):
   - **Fase A** (primeros `travel` px de scroll): sube la hoja (menos `translateY` en el panel) — “saca” el dashboard sobre el mapa.
   - **Fase B** (scroll por encima de `travel`): la hoja ya está fija arriba; solo se desplaza el **contenido** (servicios E17–E18, seguridad E19–E20).

Parámetros (vienen del dashboard):

| Prop | Origen aproximado | Significado |
| --- | --- | --- |
| `collapsedHeight` | ~50 % de alto de pantalla (380–480 px) | Cuánto se ve de la hoja al abrir. |
| `expandedTop` | `insets.top + 64` | Distancia al borde superior cuando la hoja está “abierta”. |
| `travel` | `fullHeight - collapsedHeight` | Píxeles de scroll de la fase A. |

Implementación: [HomeScrollSheet.tsx](../../apps/mobile/src/components/request/HomeScrollSheet.tsx) (`sheetTranslate`, `contentTranslate`, `Animated.event` con `useNativeDriver: true`).

En Expo/React Native, **`useNativeDriver: true`** anima `transform` en el hilo nativo (fluido); el offset del scroll sigue viniendo del `ScrollView` nativo.

### 4. Un solo “dashboard” o varias capas

Formulación correcta:

- **Una ruta / pantalla:** `ClientDashboard` (estado `compose` + sección ciudad).
- **Capa visual base:** mapa a pantalla completa.
- **Capas UI encima:** controles superiores, overlays de carga, **hoja blanca** con el flujo “pedir viaje”.
- **Contenido de la hoja:** card viaje + rails + seguridad; no es otra pantalla de navegación hasta que cambias `flowStep` (p. ej. confirmar tarifa M-C14) o abres modales (E21–E25).

Los modales (`HomePlaceEditor`, drawer, `HelpFab`) son **árboles adicionales** montados por encima (portal / `Modal` / posición absoluta según componente), no parten el mapa.

### 5. Gestos: por qué a veces “se traba” al volver a bajar

Comportamiento actual (no es bug del mapa; es diseño del scroll en dos fases):

| Situación | Qué siente el usuario | Qué hace el código |
| --- | --- | --- |
| Subiste la hoja y scrolleaste hasta seguridad | Quieres **bajar la hoja** para ver mapa | Primero hay que **subir el contenido** hasta el tope (offset ≤ `travel`). Mientras `scrollY > travel`, el panel **ya está expandido** y el gesto solo mueve texto/cards. |
| Sueltas el dedo entre `0` y `travel` | A veces la hoja **sigue sola** lenta | `snapToEdge` en `onScrollEndDrag` / `onMomentumScrollEnd`: si el offset queda a medias, hace `scrollTo({ y: 0 \| travel, animated: true })` — expansión o colapso **animado**, no instantáneo. |
| `bounces={false}` | No hay “goma” arriba/abajo | No puedes tirar de más para colapsar; dependes de bajar el offset del `ScrollView`. |

Resumen para producto: **“Bajar el dashboard” = colapsar la hoja = llevar el scroll de vuelta al inicio de la fase A**, no basta con un gesto corto en la mitad del contenido de seguridad.

Mejoras posibles (futuro, sin cambiar el mapa): gesto en la **pastilla** (handle) que colapse aunque el contenido esté abajo; `PanResponder` / Reanimated; o segunda acción “Ver mapa”. Eso sería cambio en `HomeScrollSheet`, no en `MapScreenLayout`.

### 6. Expo en una frase

**Expo** empaqueta el runtime y las APIs nativas (`expo-location`, fuentes, updates OTA); **React Native** compone la UI en JS y la sincroniza con vistas nativas (`MapView`, `ScrollView`). M-C01 es **JS + vistas nativas superpuestas**, no una WebView con el mapa de fondo.

---

## Colores en esta pantalla (arriba vs abajo)

| Zona | Uso | Hex | Token / archivo |
| --- | --- | --- | --- |
| Arriba | Fondo mapa / layout | `#E8EEF5` | [`HERCOM_COLORS.mapFallback`](../../apps/mobile/src/constants/theme.ts) — [MapScreenLayout.tsx](../../apps/mobile/src/components/uber/MapScreenLayout.tsx), overlay en [ClientDashboard.tsx](../../apps/mobile/src/screens/ClientDashboard.tsx) |
| Arriba | Velo detrás de barra de estado y E05/E06 | blanco 92 % → 0 | [MapScreenLayout.tsx](../../apps/mobile/src/components/uber/MapScreenLayout.tsx) |
| Arriba | Punto ubicación | `#0B70FE` + borde blanco | [`BLUE_ROLES.action`](../../apps/mobile/src/constants/theme.ts) — [UserLocationDot.tsx](../../apps/mobile/src/components/request/UserLocationDot.tsx) |
| Arriba / CTAs | Recojo, flecha, iconos atajos | `#0B70FE` | [`BLUE_ROLES.action`](../../apps/mobile/src/constants/theme.ts) |
| Abajo | Fondo hoja | `#FFFFFF` | [HomeScrollSheet.tsx](../../apps/mobile/src/components/request/HomeScrollSheet.tsx) |
| Abajo | Caja destino | `#F1F5F9` | = [`surfaceMuted`](../../apps/mobile/src/constants/theme.ts) — [HomeTripCard.tsx](../../apps/mobile/src/components/request/HomeTripCard.tsx) |
| Abajo (scroll) | Títulos | `#0F172A` | [`HERCOM_COLORS.text`](../../apps/mobile/src/constants/theme.ts) |
| Abajo (scroll) | Lienzo sección seguridad (E19–E20) | `MOBILITY.canvas` | [HomeSafetySection.tsx](../../apps/mobile/src/components/request/HomeSafetySection.tsx) |
| Abajo (scroll) | Bento rojo + azul (consecuencias 2×2 dentro del azul) | `#070B14→#2563EB` · `#B91C1C→#1A0909` | [HomeSafetySection.tsx](../../apps/mobile/src/components/request/HomeSafetySection.tsx) |
| Abajo (scroll) | Glass action bars («Infórmame más», campaña) | `rgba(255,255,255,0.08)` + borde `0.14` | [HomeSafetySection.tsx](../../apps/mobile/src/components/request/HomeSafetySection.tsx) |

### Logo Hercom (raster vs UI)

| Activo | Hex | Enlace |
| --- | --- | --- |
| Logo web | `#0060F0` (+ gris `#F0F0F0`) | [logo.png](../../apps/landing-page/public/logo.png) |
| Marca móvil | `#0070F0` / `#0060F0` | [hercom-mark.png](../../apps/mobile/assets/images/hercom-mark.png) |
| Splash / app | `#0B70FE` | [app.json](../../apps/mobile/app.json), [BrandSplash.tsx](../../apps/mobile/src/components/BrandSplash.tsx), [theme.ts](../../apps/mobile/src/constants/theme.ts) |

---

## Elementos numerados

Habla en chat: **M-C01.E05** = botón menú, etc.

| ID | Nombre corto | Enlace código |
| --- | --- | --- |
| **E01** | Mapa | [ClientDashboard.tsx](../../apps/mobile/src/screens/ClientDashboard.tsx) (`MapView`) |
| **E02** | Overlay cargando | [ClientDashboard.tsx](../../apps/mobile/src/screens/ClientDashboard.tsx) (`MapPositionLoadingOverlay`) |
| **E03** | Punto GPS | [UserLocationDot.tsx](../../apps/mobile/src/components/request/UserLocationDot.tsx) |
| **E04** | Fila superior | [MapScreenLayout.tsx](../../apps/mobile/src/components/uber/MapScreenLayout.tsx) `topOverlay` |
| **E05** | Menú | [HamburgerButton.tsx](../../apps/mobile/src/components/HamburgerButton.tsx) (`variant="light"`) |
| **E06** | Auxilio / escudo | [HelpFab.tsx](../../apps/mobile/src/components/HelpFab.tsx) |
| **E07** | Hoja blanca | [HomeScrollSheet.tsx](../../apps/mobile/src/components/request/HomeScrollSheet.tsx) |
| **E08** | Card viaje | [HomeTripCard.tsx](../../apps/mobile/src/components/request/HomeTripCard.tsx) |
| **E09** | Bolita origen | [HomeTripCard.tsx](../../apps/mobile/src/components/request/HomeTripCard.tsx) (`OriginDot`) |
| **E10** | Fila recojo | [HomeTripCard.tsx](../../apps/mobile/src/components/request/HomeTripCard.tsx) |
| **E11** | Campo destino | [HomeTripCard.tsx](../../apps/mobile/src/components/request/HomeTripCard.tsx) |
| **E12** | Botón flecha | [HomeTripCard.tsx](../../apps/mobile/src/components/request/HomeTripCard.tsx) |
| **E13** | Casa | [HomeRequestSheet.tsx](../../apps/mobile/src/components/request/HomeRequestSheet.tsx) |
| **E14** | Favorito 1 | idem |
| **E15** | Favorito 2 | idem |
| **E16** | Más ⋯ | [HomePlaceModals.tsx](../../apps/mobile/src/components/request/HomePlaceModals.tsx) (`HomePlacesModal`) |
| **E17** | Título servicios | [HomeServicesRail.tsx](../../apps/mobile/src/components/request/HomeServicesRail.tsx) |
| **E18** | Carril servicios | [HomeServicesRail.tsx](../../apps/mobile/src/components/request/HomeServicesRail.tsx) |
| **E19** | Título seguridad | [HomeSafetySection.tsx](../../apps/mobile/src/components/request/HomeSafetySection.tsx) |
| **E20** | Card seguridad | [HomeSafetySection.tsx](../../apps/mobile/src/components/request/HomeSafetySection.tsx) |

**Ajustes visuales vigentes (rev. 37):**
- «Ver campaña Cuidando Vidas» abre el inicio de `hercom.pe`; «Infórmame más» conserva la página de campaña.
- Chofer Premium usa la misma foto 4:3 del inicio comercial (chofer HERCOM + cliente), empaquetada localmente y sin recorte.
- Atención médica abre un modal claro de centros cercanos; cada centro usa la acción directa **«Ir»** (la navegación externa queda como detalle de implementación).

### Overlays (no siempre visibles)

| ID | Nombre | Enlace |
| --- | --- | --- |
| E21 | Editor Casa / Favorito | [HomePlaceModals.tsx](../../apps/mobile/src/components/request/HomePlaceModals.tsx) (`HomePlaceEditor`) |
| E22 | Lista lugares | [HomePlaceModals.tsx](../../apps/mobile/src/components/request/HomePlaceModals.tsx) (`HomePlacesModal`) |
| E23 | Menú lateral | [SideDrawer.tsx](../../apps/mobile/src/components/SideDrawer.tsx) |
| E24 | Centro seguridad (modal) | [HelpFab.tsx](../../apps/mobile/src/components/HelpFab.tsx) |
| E25 | Permiso GPS | [LocationAccessPrompt.tsx](../../apps/mobile/src/components/request/LocationAccessPrompt.tsx) |

---

## Otras variantes del mismo dashboard

| ID inventario | Qué cambia | Enlace |
| --- | --- | --- |
| M-C16 / M-C17 | Mapa + viaje activo | [ClientActiveTripSheet.tsx](../../apps/mobile/src/components/uber/ClientActiveTripSheet.tsx) |
| M-C11 | Búsqueda dirección | [AddressAutocomplete.tsx](../../apps/mobile/src/components/AddressAutocomplete.tsx) |
| M-C14 | Confirmar tarifa | [ClientDashboard.tsx](../../apps/mobile/src/screens/ClientDashboard.tsx) + [ServiceSchedulePicker.tsx](../../apps/mobile/src/components/request/ServiceSchedulePicker.tsx) |

Este archivo documenta solo el **home por defecto (M-C01)**.

---

## Validación

- [ ] El plano de palitos coincide con el celular  
- [ ] IDs y enlaces OK  
- [ ] Colores arriba/abajo OK  

Cuando marques OK, seguimos con **M-C11** (búsqueda) o **drawer** (menú) — tú eliges.