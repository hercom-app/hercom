# Dashboard cliente — maquetación (código ↔ Figma)

Pantalla: `ClientDashboard` con `menuSection === "ciudad"` y `flowStep === "compose"`.  
Figma: marco `ClientDashboard` (antes `dashboard-cliente`, id `2258:38`).

## Lo que ves (de atrás hacia adelante)

No es un modal del sistema: es un **panel blanco anclado abajo** sobre un **mapa a pantalla completa**. El menú **ClientTabBar** es otra capa flotante (no va dentro del panel blanco en la app; en Figma puede estar agrupado en el mismo frame).

**Cómo leer el diagrama:** cada nombre va **encima** del bloque que representa.  
`MapScreenLayout` ocupa **todo el ancho y alto** del home (rectángulo grande), pero **no todo es mapa**: la línea `════` marca la frontera entre la zona del mapa (arriba) y la banda del panel `HomeScrollSheet` (abajo, prop `bottomSheet`).

```
              ClientDashboard
┌─────────────────────────────────────────────┐
│                                             │
│              MapScreenLayout                  │
│   (rectángulo full-screen; abajo va el sheet) │
│ ┌─────────────────────────────────────────┐ │
│ │            SafePaddedMap                 │ │
│ │ ┌─────────────────────────────────────┐ │ │
│ │ │                                     │ │ │
│ │ │          MapView (mapa)             │ │ │
│ │ │                                     │ │ │
│ │ │         UserLocationDot             │ │ │
│ │ └─────────────────────────────────────┘ │ │
│ │                                         │ │
│ │              TopScrim                    │ │
│ │              topOverlay                  │ │
│ │              HelpFab          (flotante) │ │
│ ╞═════════════════════════════════════════╡ │
│ │ frontera mapa ↑  |  panel ↓ (no es mapa)│ │
│ │                                         │ │
│ │            HomeScrollSheet               │ │
│ │ ┌─────────────────────────────────────┐ │ │
│ │ │           sheetHandle                 │ │ │
│ │ │           HomeGreeting              │ │ │
│ │ │           HomeTripCard              │ │ │
│ │ │           HomeServicesRail          │ │ │
│ │ └─────────────────────────────────────┘ │ │
│ └─────────────────────────────────────────┘ │
│                                             │
│   (hueco / mapa entre sheet y borde)        │
│              ClientTabBar                     │
│         pastilla flotante (hermano)          │
└─────────────────────────────────────────────┘
```

Vista de **capas** (misma pantalla, piezas superpuestas):

```
  [4] ClientTabBar          ████████████  ← encima de todo (abajo)
  [3] HomeScrollSheet       ░░░░░░░░░░░░  ← solo banda inferior
  [2] HelpFab, TopScrim     ············  ← sobre el mapa
  [1] SafePaddedMap         ▓▓▓▓▓▓▓▓▓▓▓▓  ← fondo, full screen
      MapScreenLayout       envuelve [1][2][3] en el home
      ClientDashboard       envuelve todo + [4]
```

En código, `MapScreenLayout` declara tres “huecos”: `map` (capa 1), overlays arriba (`topOverlay`, `mapOverlay`) y `bottomSheet` (capa 3). El mapa **sigue siendo alto completo** debajo; el panel blanco **solo tapa visualmente** la parte de abajo.

### Scroll del panel

`HomeScrollSheet` hace dos cosas a la vez:

1. **Primeros `travel` px de scroll** — el panel **sube** hacia `expandedTop` (cubre más mapa). El contenido va compensado para parecer fijo.
2. **Después** — solo se desplaza el contenido dentro del panel (si hace falta).

El alto del panel visible al inicio lo define `homePanelCollapsedHeight` en `ClientDashboard.tsx`. El alto máximo del panel se limita al contenido real (`onLayout`) para no dejar un bloque blanco enorme bajo “Nuestros servicios”.

---

## Árbol de capas (nombres = código)

### Nivel pantalla

| Figma / doc | Componente | Archivo |
|-------------|------------|---------|
| `ClientDashboard` | `ClientDashboard` | `screens/ClientDashboard.tsx` |
| — | `ClientTabBar` | `components/client/ClientTabBar.tsx` |
| — | `MapScreenLayout` | `components/mobility/MapScreenLayout.tsx` |

### Mapa y overlays

| Capa | Componente | Archivo |
|------|------------|---------|
| Mapa | `SafePaddedMap` → `MapView` | `ClientDashboard.tsx` (local) |
| Punto GPS | `UserLocationDot` | `components/request/UserLocationDot.tsx` |
| Carga mapa | `MapPositionLoadingOverlay` | import en `ClientDashboard` |
| Velo superior | `TopScrim` | interno `MapScreenLayout.tsx` |
| Fila superior | `topOverlay` | `ClientDashboard` (prop) |
| Centro seguridad | `HelpFab` | `components/HelpFab.tsx` |

### Panel blanco (`bottomSheet` → `HomeRequestSheet`)

| Capa | Componente | Archivo |
|------|------------|---------|
| Envoltorio lógico | `HomeRequestSheet` | `components/request/HomeRequestSheet.tsx` |
| Panel + scroll | `HomeScrollSheet` | `components/request/HomeScrollSheet.tsx` |
| Asa | `sheetHandle` (View 40×4) | `HomeScrollSheet.tsx` |
| Columna contenido | `View` `gap: 12`, `paddingHorizontal: 16` | `HomeRequestSheet.tsx` |

### Dentro de la columna

| Orden | Componente | Contenido |
|-------|------------|-----------|
| 1 | `HomeGreeting` | `greetingLine(firstName)` — `lib/homeGreeting.ts` |
| 2 | `HomeTripCard` | Ver subárbol abajo |
| 3 | (opcional) `Text` error | `HomeRequestSheet` |
| 4 | `HomeServicesRail` | Título + `ScrollView` horizontal de `ServiceCard` |

### `HomeTripCard`

| Capa | Símbolo |
|------|---------|
| Tarjeta | `View` con borde + sombra |
| Origen | `originRow` → `OriginDot`, `onOriginPress`, texto “Punto de recojo” |
| Destino | `destinationRow` → `DestinationDot`, `onDestinationPress`, `HOME_DESTINATION_PROMPT` |
| Atajos | `shortcutsRow` → `ShortcutButton_home` / `_work` / `_more` |

### `HomeServicesRail`

| Capa | Símbolo |
|------|---------|
| Título | texto “Nuestros servicios” |
| Carril | `ScrollView` horizontal |
| Tarjetas | `ServiceCard_premium`, `_corporativo`, `_seguro`, `_flota` (`HOME_SERVICES`) |

### `ClientTabBar`

| `ClientTab` key | Label UI |
|-----------------|----------|
| `pedir` | Inicio |
| `ayuda` | Explorar |
| `servicios` | Reservas |
| `perfil` | Perfil |

Pestaña activa: `activeTabCapsule` (cápsula azul clara).

---

## Las ~39 capas de Figma (agrupadas)

En Figma muchas capas son **decoración html.to.design** (calles del mapa, márgenes, iconos sueltos). En app **no existen** como componentes.

| Grupo Figma | Capas típicas | ¿En app? |
|-------------|---------------|----------|
| Mapa | `SafePaddedMap`, roads, `UserLocationDot` | Solo mapa real + dot |
| Estado sistema | `systemStatusBar` | No (solo mockup) |
| Overlay top | `TopScrim`, `topOverlay`, `HelpFab` | Sí |
| Panel | `HomeScrollSheet`, `sheetHandle`, contenido | Sí |
| Tarjeta viaje | `HomeTripCard` + hijos | Sí |
| Servicios | `HomeServicesRail_*`, `ServiceCard_*` | Sí (4 servicios en app) |
| Tabs | `ClientTabBar`, `tab_*` | Sí (hermano del panel, no hijo del sheet) |

Modales **fuera** del frame estático: `HomePlaceEditor`, `HomePlacesModal`, modal de `HelpFab`, `LocationAccessPrompt`.

---

## Props que mandan el layout

| Prop / constante | Dónde | Efecto |
|------------------|-------|--------|
| `homePanelCollapsedHeight` | `ClientDashboard` | Cuánto panel se ve sin scroll |
| `homePanelExpandedTop` | `ClientDashboard` | Techo del panel al expandir |
| `tabBarBottomClearance` / `clientTabBarBottomOffset` | `ClientTabBar` | Pastilla separada del borde y del sistema |
| `bottomInset` en `HomeScrollSheet` | `HomeRequestSheet` | Margen inferior del panel (no tapa la tab bar) |
| `MOBILITY.radius.sheet` | tema | Radio superior del panel |

---

## Navegación del cliente (sin menú lateral)

La navegación principal es **ClientTabBar**. El menú lateral (`SideDrawer`) y el botón hamburguesa **no** se usan en el flujo pasajero actual; perfil y ajustes se abren con la pestaña **Perfil**.

---

## Referencias

- Vista funcional M-C01: [M-C01-cliente-home.md](./M-C01-cliente-home.md)
- Bridge HTML → Figma: `apps/design-html/screens/m-c10-home.html`