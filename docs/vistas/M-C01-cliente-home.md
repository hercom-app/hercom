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
│  │   │ E20  banner oscuro + cifras │ │  │
│  │   │      4 tarjetas alerta 2×2  │ │  │
│  │   │      [ Infórmame más → ]    │ │  │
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
| Abajo (scroll) | Bloque estadísticas (no se toca) | `#0F1E3A` | [`BLUE_ROLES.contrast`](../../apps/mobile/src/constants/theme.ts) — [HomeSafetySection.tsx](../../apps/mobile/src/components/request/HomeSafetySection.tsx) |
| Abajo (scroll) | 4 tarjetas de consecuencias | ámbar → naranja → rojo → carmesí | [`ALERT_SCALE`](../../apps/mobile/src/constants/theme.ts) |
| Abajo (scroll) | CTA «Infórmame más» | `#0B70FE` | [`BLUE_ROLES.action`](../../apps/mobile/src/constants/theme.ts) |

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