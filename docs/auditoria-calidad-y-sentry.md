# Auditoría de calidad y Sentry

Auditoría de la app móvil (`apps/mobile`, Expo / React Native). Fecha: 19 de diciembre de 2026.

Alcance: pantallas y clientes de API que existen en el repo. Cada hallazgo cita archivo y línea del código actual. No se listan fallos que el código ya no tiene.

Sentry está configurado. `apps/mobile/index.ts` importa `src/lib/sentry.ts` antes de montar `App`. `Sentry.init` corre solo si hay `EXPO_PUBLIC_SENTRY_DSN`, y en desarrollo queda apagado (`enabled: !__DEV__`).

Issues abiertos consultados en Sentry (`hercom-app`, últimos 30 días): [HERCOM-APP-38](https://hercom.sentry.io/issues/HERCOM-APP-38), [HERCOM-APP-3A](https://hercom.sentry.io/issues/HERCOM-APP-3A), [HERCOM-APP-36](https://hercom.sentry.io/issues/HERCOM-APP-36), [HERCOM-APP-39](https://hercom.sentry.io/issues/HERCOM-APP-39), [HERCOM-APP-8](https://hercom.sentry.io/issues/HERCOM-APP-8). El código actual ya define `atFinalStop` en `ServiceCard.tsx` y `MoneySummary` ya no usa `insets`. Esos dos títulos de Sentry corresponden a builds anteriores; conviene confirmar en un evento nuevo si el stack sigue apuntando al código de hoy.

---

## Parte 1 — Incongruencias lógicas y riesgos de Sentry

### 1. Accesos sin validación

| Hallazgo | Evidencia | Qué puede pasar |
| --- | --- | --- |
| Geocoding asume que `results` siempre es un arreglo | `apps/mobile/src/lib/googleGeocoding.ts` L21-24 tipa `results: GoogleGeocodeResult[]`. L202 hace `data.results.length` sin comprobar que exista. | Si Google responde `200` con un cuerpo sin `results`, se lanza `TypeError` y el recojo cae al `catch` de `resolvePickupAddress`. El cliente ve «Ubicación actual» (`ClientDashboard.tsx` L2190-2193) o el pin se queda sin dirección. |
| Places y hospitales casteen el JSON sin esquema en runtime | `googlePlaces.ts` L396 y L474; `nearbyHealthCenters.ts` L151 y L157. Places sí valida `formattedAddress`, `location` y `addressComponents` (L475-484). Autocomplete usa `data.suggestions ?? []` (L397). | Un cuerpo raro no tumba autocomplete. En geocoding sí, por el punto anterior. |
| Borradores locales se castean tras `JSON.parse` | `clientRequestDraft.ts` L60; `driverRegistration.ts` L119 y L145; `pickProfilePhoto.ts` L224. El parse está en `try/catch`. El registro de chofer exige `version === 1`. El borrador del cliente no valida forma. | Un JSON corrupto no tumba la app. Un JSON válido con campos raros puede restaurar un pedido a medias. |
| `advanceSentAt!` | `ClientDashboard.tsx` L1035. Solo se renderiza en la rama `advanceSent && !editingAdvance`. | No es un crash mientras esa rama se mantenga. Si alguien mueve el texto fuera de esa condición, `formatClientDateTime` recibe `undefined`. |

Convex ya entrega datos tipados (`useQuery` / `useMutation`). El riesgo de forma está en Google, SecureStore y el casteo `as FulfillTopUpActionResult` de la recarga (`DriverWalletTopUpView.tsx` L108 y L152).

### 2. Async sin timeout, sin `catch` o sin error visible

| Hallazgo | Evidencia | Qué puede pasar |
| --- | --- | --- |
| `fetch` a Google sin timeout | `googlePlaces.ts` L383 y L460; `googleGeocoding.ts` L196; `nearbyHealthCenters.ts` L128 y L168. No usan `withTimeout`. | Con red lenta la búsqueda de dirección, el geocoder y el listado de hospitales pueden quedarse esperando. `withTimeout` ya existe en `apps/mobile/src/lib/withTimeout.ts` y sí se usa en la subida de documentos (`driverRegistration.ts` L400-404). |
| GPS sin timeout | `pickupLocation.ts` L111-113 `getCurrentPositionAsync`. `readPickupCoordinates` no corta la espera. | El home puede quedarse en `pickupResolving` si el GPS no entrega fix. |
| Valoración del chofer muestra el mensaje crudo | `DriverDashboard.tsx` L135-138 usa `error.message`. El cliente, en el mismo flujo, usa `convexErrorMessage` (`ClientPendingRating.tsx` L84). | El chofer puede ver `[CONVEX ...] Server Error` en vez de «Hemos tenido un error. Comunícate con Soporte.» |
| Acciones del viaje del chofer también usan `error.message` | `ServiceCard.tsx` L163, L200 y L214. | Mismo texto técnico en «Salir a recoger», iniciar o cerrar el viaje. |
| Aceptar oferta usa `error.message` | `ClientDashboard.tsx` L490-491. | El cliente puede ver el error crudo de Convex al elegir chofer. |
| Push denegado no deja aviso en pantalla | `NotificationBridge.tsx` L81-83 devuelve `null` y L121-125 solo hace `console.warn`. | La app sigue. Ofertas y avisos dependen de abrir la pantalla. No hay texto que diga que las notificaciones están apagadas. |
| `convexErrorMessage` manda a Sentry los `ArgumentValidationError` que no reconoce | Si el texto trae `missing required field` o `unexpected field`, L43-54 lo traduce y sale antes de Sentry. Cualquier otro `ArgumentValidationError` cae en `isTechnicalServerError` (L137) y se captura (L57-62). | Un error de validación con otra redacción abre un issue de Sentry y la persona ve «Hemos tenido un error. Comunícate con Soporte.» |

Lo que sí está cubierto:

- Crear solicitud: `try/catch/finally` y `setSubmitting` (`ClientDashboard.tsx` L2643-2692).
- Confirmar anticipo: `advanceSending` deshabilita el botón (L1039-1065).
- Chat de soporte: `sending` bloquea un segundo envío (`SupportChatScreen.tsx` L61-75).
- Ofertar: `TacticalButton` recibe `loading` y `disabled` (`DriverRequestsTab.tsx` L632-636).
- Recarga: el botón «Recargar» queda `disabled` con `submitting` (`DriverWalletTopUpView.tsx` L316). `syncPendingTopUp` usa `syncInFlightRef` (L99-118).
- Cámara o galería denegada: `captureImage` lanza un mensaje claro (`pickProfilePhoto.ts` L120-128). Cancelar la foto devuelve `null` (L161-163).
- Checklist: `handleSave` exige documentos, 6 fotos y notas, y apaga `saving` en error (`ChecklistRecojoScreen.tsx` L227-239).

### 3. Doble toque y condiciones de carrera

El `disabled` de React llega en el siguiente render. Un segundo toque en el mismo instante puede entrar otra vez si la función no mira un ref o el estado al inicio.

| Hallazgo | Evidencia | Qué puede pasar |
| --- | --- | --- |
| «Buscar choferes» no sale si ya está enviando | `handleSubmit` (`ClientDashboard.tsx` L2603) no revisa `submitting`. El botón sí pone `disabled={submitting \|\| !canSearchDrivers}` (L3996). | Dos toques rápidos pueden llamar `createService` dos veces antes del re-render. |
| «Recargar» igual | `handleRecargar` (`DriverWalletTopUpView.tsx` L132-137) no sale si `submitting` ya es verdadero. | Dos sesiones de Mercado Pago si el toque entra antes del `disabled`. |
| Aceptar oferta | `handleAcceptOffer` (L479-481) no sale si `acceptingOfferId` ya está puesto. | Dos `acceptOffer` seguidos. El segundo debería fallar en servidor; la UI puede mostrar error después de haber aceptado. |
| Cancelar | `handleCancel` (L465) y `handleCancelListedService` (L2049) no salen si ya están cancelando. El botón de la tarjeta sí usa `disabled={cancelling}` (L1497). | Doble cancelación. |
| Acciones del chofer | `run` (`ServiceCard.tsx` L157-159) pone `busyAction` pero no sale si ya está ocupado. `handleConfirmAdvance` (L169) y `handleSlideStartTrip` (L183) tampoco. | Doble «Recibí», doble cambio de estado o doble inicio si el deslizador dispara dos veces. |
| Ofertar | `submitOffer` (`DriverRequestsTab.tsx` L136-153) no sale si `submitting` ya es verdadero. El botón sí se deshabilita. | Dos ofertas del mismo viaje. |
| Geocoder del recojo | `geocodePickupInBackground` (`ClientDashboard.tsx` L2185-2194) no cancela la respuesta vieja. `rememberDetectedOrigin` sí ignora el resultado si el origen ya tiene texto (L2157-2158). | Mientras el origen sigue vacío, dos geocoders en vuelo pueden dejar la dirección del que responda último. Si el cliente ya eligió un origen, la respuesta tardía no lo pisa. |

### 4. Permisos y ciclo de vida

| Hallazgo | Evidencia | Qué puede pasar |
| --- | --- | --- |
| Ubicación del cliente negada | El arranque pone `locationPrompt` en `ask` o `blocked` (`ClientDashboard.tsx` L2213-2217). `LocationAccessPrompt` ofrece «Permitir» y «Ahora no». Al volver a primer plano, si el origen sigue vacío, reintenta (L2267-2288). | El flujo no se cae. Sin permiso, el recojo no se precarga y hay que elegir el punto a mano. |
| GPS apagado | L2219 pone `gps-off`. | Mismo camino: el aviso pide activar la ubicación. |
| Ubicación del chofer negada | `useDriverOfferLocation.ts` L25-28 deja el error «Activa la ubicación para ver solicitudes cercanas.» Ofertar sin GPS lanza en `getDriverGpsForOffer` (L62-64) y `submitOffer` lo muestra en un Alert. | La lista no se cae. No puede ofertar hasta conceder el permiso. |
| Ubicación en segundo plano negada | `startTripLocationUpdates` devuelve `false` (`backgroundTripTracking.ts` L193-194). `useDriverLiveTracking.ts` L113-123 cae al GPS en primer plano y avisa que hace falta «Todo el tiempo». | Con Waze abierto la ruta puede dejar de guardarse. El aviso existe. |
| Notificaciones negadas | Ver sección 2. El registro termina en silencio. | No hay crash. El chofer o el cliente no reciben el aviso fuera de la app. |
| Cámara o galería negada o cancelada | Permiso denegado: error visible. Cancelar: `null`, la pantalla no cambia la foto. Si Android mata la actividad, `ensurePendingPhotoRecovered` recupera la foto (`App.tsx` L107-113, `pickProfilePhoto.ts` L185-214). | El flujo de foto está cubierto. Falta probar en un teléfono real el kill de la actividad. |
| Gate de requisitos | `SystemRequirementsGate.tsx` L293-310 no deja pasar si falta un requisito. Al volver de Ajustes, `useSystemRequirements.ts` L40-45 vuelve a revisar. | Si el usuario niega y no abre Ajustes, se queda en el checklist. Es el comportamiento buscado. El gate está en el código local y todavía no forma parte del último commit de `main`. |
| Vuelta de Mercado Pago | `WalletCheckoutReturnListener` y `syncPendingTopUp`. Si el pago sigue pendiente, el Alert pide tocar «Confirmar». | Si el usuario cierra el navegador sin pagar, no se acredita. El botón «Confirmar» aparece cuando hay `pendingOrderId`. |

### 5. Sentry: filtros

`apps/mobile/src/lib/sentry.ts` L11-18 solo define `dsn`, `enabled`, `sendDefaultPii`, `attachStacktrace`, `enableNative`, `enableNativeCrashHandling` y `tracesSampleRate: 0.05`.

No hay `beforeSend`, `ignoreErrors` ni `denyUrls`.

Hoy pueden llegar a Sentry, sin filtro:

- `ArgumentValidationError` cuya redacción no coincide con `missing required field` ni `unexpected field`. Esos dos casos sí se traducen y no se envían (L43-54). El resto se captura en L57-62.
- Caídas de red del teléfono, si una promesa queda sin `catch` y el handler global de `appErrorReporter.ts` L261-272 la reporta a Convex. Ese handler no llama a Sentry por sí mismo; Sentry las ve si el SDK las recoge como rechazo no manejado.
- `AbortError` no aparece en el código de la app. No hay `AbortController` en los `fetch` de Google.

`AppErrorBoundary.tsx` L35 captura excepciones de render. Eso sí debe seguir llegando a Sentry.

Ruido esperado que conviene filtrar en `beforeSend`: mensajes de permiso denegado que la UI ya muestra, `Network request failed`, y validaciones de negocio que `KNOWN_SERVER_MESSAGES` ya traduce.

---

## Parte 2 — Plan de testing

| ID | Vista / Módulo | Riesgo lógico o de Sentry encontrado | Tipo de prueba | Archivo / línea | Caso exacto a probar |
| --- | --- | --- | --- | --- | --- |
| QA-01 | Recojo / geocoding | `data.results.length` sin validar | Unitaria | `apps/mobile/src/lib/googleGeocoding.ts` L201-202 | Positivo: `status: "OK"` y un resultado con componentes de Lima devuelve dirección. Negativo: `status: "OK"` y `results` ausente. Hoy lanza `TypeError`. Edge: `results: []` debe lanzar el error de «no encontró dirección», no un `TypeError`. |
| QA-02 | Places | `fetch` sin timeout | Unitaria | `apps/mobile/src/lib/googlePlaces.ts` L383-390; `AddressAutocomplete.tsx` L307-333 | Positivo: respuesta OK y la lista se llena. Negativo: el servidor no responde; hoy la búsqueda puede quedarse en carga. Edge: una respuesta vieja ya se ignora con `requestIdRef`; el timeout no debe mostrar el error de esa búsqueda vieja. |
| QA-03 | Geocoding | `fetch` sin timeout | Unitaria | `apps/mobile/src/lib/googleGeocoding.ts` L196 | Igual que QA-02, con la URL de Geocoding. Negativo: red cortada. Edge: HTTP 200 con JSON inválido. |
| QA-04 | Hospitales | `fetch` sin timeout; si `response.json()` falla en el error HTTP, el `catch` de la pantalla muestra un mensaje genérico | Integración | `apps/mobile/src/lib/nearbyHealthCenters.ts` L150-154; `HelpFab.tsx` L328-334 | Positivo: hay hospitales. Negativo: GPS denegado y sin `fallbackCenter` muestra «Activa el GPS…». Edge: Places responde 500 con cuerpo que no es JSON. |
| QA-05 | Home cliente | GPS sin timeout | Ciclo de vida | `apps/mobile/src/lib/pickupLocation.ts` L111-113; `ClientDashboard.tsx` L2199-2228 | Positivo: permiso concedido y fix reciente usa `lastKnown`. Negativo: permiso denegado muestra el aviso y no deja el spinner eterno. Edge: permiso concedido y `getCurrentPositionAsync` no resuelve. |
| QA-06 | Confirmar viaje | Doble toque en «Buscar choferes» | E2E | `ClientDashboard.tsx` L2603 y L3994-3996 | Positivo: un toque crea un servicio. Negativo: formulario incompleto no llama a `createService`. Edge: dos toques en menos de 100 ms crean un solo servicio. |
| QA-07 | Recarga | Doble toque en «Recargar» | E2E | `DriverWalletTopUpView.tsx` L132-140 y L314-316 | Positivo: un toque abre un checkout. Negativo: monto fuera de rango muestra «Monto inválido». Edge: dos toques rápidos crean una sola orden. |
| QA-08 | Elegir chofer | Doble toque en aceptar; error crudo | Integración | `ClientDashboard.tsx` L479-491 | Positivo: aceptar cierra el modal. Negativo: oferta ya tomada muestra error. Edge: dos toques no dejan la oferta aceptada y un Alert de error a la vez. El texto visible no debe contener `Server Error`. |
| QA-09 | Viaje chofer | `run` y anticipo sin guarda de reentrada; error crudo | Integración | `ServiceCard.tsx` L157-180 | Positivo: «Recibí» marca el anticipo. Negativo: cliente aún no confirmó, el botón sigue deshabilitado (L356). Edge: dos toques en «Llegué al punto de recojo» mandan un solo cambio de estado. |
| QA-10 | Ofertar | `submitOffer` no sale si ya está enviando | Integración | `DriverRequestsTab.tsx` L136-153 | Positivo: oferta válida cierra la hoja. Negativo: saldo insuficiente abre el Alert y no llama a la mutación. Edge: dos toques en «Ofertar» crean una sola oferta. GPS denegado muestra el Alert de ubicación. |
| QA-11 | Valoración chofer | `error.message` crudo | Unitaria | `DriverDashboard.tsx` L135-138 | Negativo: la mutación rechaza con un error Convex técnico. El texto en pantalla debe ser el de soporte, igual que en `ClientPendingRating.tsx` L84. |
| QA-12 | Sentry | Sin `beforeSend` / `ignoreErrors`; `ArgumentValidationError` no reconocido se captura | Unitaria | `apps/mobile/src/lib/sentry.ts` L11-18; `convexErrorMessage.ts` L33-62 y L132-139 | Positivo: un `Server Error` técnico se captura una vez. Negativo: «Este DNI ya está registrado» no se envía a Sentry. Edge: `missing required field` muestra «Revisa el campo…» y no llama a Sentry. Otro `ArgumentValidationError` sin esa redacción hoy sí se captura. |
| QA-13 | Notificaciones | Permiso denegado en silencio | Ciclo de vida | `NotificationBridge.tsx` L77-83 y L114-125 | Negativo: el usuario niega el diálogo. La app abre el home y no registra token. Edge: concede el permiso después, en Ajustes, y al volver a primer plano el token se guarda. |
| QA-14 | Cámara | Permiso denegado o actividad matada | Ciclo de vida | `pickProfilePhoto.ts` L119-128 y L185-214 | Negativo: denegar cámara muestra «Necesitamos la cámara para la foto.» Cancelar no borra la foto anterior. Edge: Android mata la app al abrir la cámara y, al volver, la foto reaparece en el mismo campo. |
| QA-15 | Tracking | Segundo plano denegado | Ciclo de vida | `backgroundTripTracking.ts` L184-194; `useDriverLiveTracking.ts` L113-123 | Positivo: «Todo el tiempo» inicia el servicio de ubicación. Negativo: solo «Mientras se usa» muestra el Alert y sigue con GPS en primer plano. Edge: pasar a Waze y volver no duplica el watcher. |
| QA-16 | Mapa Android | `setPadding` con mapa nulo | Ciclo de vida | `ClientDashboard.tsx` L1601-1614; Sentry HERCOM-APP-36 | Positivo: el padding se aplica después de `onMapReady`. Edge: abrir y cerrar el viaje activo varias veces en Android no cierra la app. Los otros `MapView` (L3138, L3461, pin, home del chofer) no pasan `mapPadding` en el primer frame. |
| QA-17 | Borrador cliente | JSON sin validar forma | Unitaria | `apps/mobile/src/lib/clientRequestDraft.ts` L41-68 | Positivo: borrador con contenido se restaura. Negativo: JSON roto devuelve `null`. Edge: JSON con `origin` numérico hace que `hasContent` lance; el `catch` de L66-67 hoy devuelve `null`. El test debe fijar que el home no se cae. |
| QA-18 | Gate de requisitos | Permiso negado y vuelta desde Ajustes | Ciclo de vida | `SystemRequirementsGate.tsx` L287-310; `useSystemRequirements.ts` L36-45 | Negativo: ubicación denegada deja el checklist y no muestra el mapa. Positivo: conceder en Ajustes y volver habilita «Continuar». Edge: conceder y revocar otra vez vuelve a bloquear. |

---

## Primeros 5 tests para hoy

1. **QA-01** — Unitaria de `reverseGeocodeWithGoogle`: cuerpo sin `results` no debe lanzar `TypeError`.
2. **QA-12** — Unitaria de `convexErrorMessage`: un mensaje de negocio no se trata como error técnico; un `Server Error` sí.
3. **QA-02** — Unitaria del `fetch` de Places con timeout, reutilizando `withTimeout`.
4. **QA-06** — Prueba de doble toque en `handleSubmit` / «Buscar choferes»: una sola llamada a `createService`.
5. **QA-05** — Ciclo de vida del GPS: permiso denegado y `getCurrentPositionAsync` que no responde no dejan el home cargando sin salida.

¿Quieres que escriba estos 5 tests directamente en el repo?
