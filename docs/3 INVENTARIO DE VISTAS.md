# Inventario de vistas

Catálogo de **pantallas y rutas** que ve una persona (cliente, chofer o staff). Sirve para corregir **una vista por una**.

**Enlaces:** cada ruta es un enlace. En Cursor, **Ctrl+clic** (Mac: **Cmd+clic**) en el texto azul abre ese archivo en el editor. Las rutas empiezan en la **raíz del repo** (`hercom/`).

Documentos relacionados:

| N.º | Archivo | Para qué |
| --- | --- | --- |
| 0 | [docs/0 REGLAS DE NEGOCIO.md](0%20REGLAS%20DE%20NEGOCIO.md) | Reglas RN-XXX |
| 1 | [docs/1 DICCIONARIO DATOS.md](1%20DICCIONARIO%20DATOS.md) | Tablas y campos |
| 2 | [docs/2 INVENTARIO DE CODIGO.md](2%20INVENTARIO%20DE%20CODIGO.md) | Archivos y carpetas |
| 3 | Este archivo | **Vistas** (UI visible) |
| 4 | [docs/4 FLUJO TOTAL Y VISTAS.md](4%20FLUJO%20TOTAL%20Y%20VISTAS.md) | Flujo cliente y chofer, con permisos y vistas en paralelo |
| — | [docs/vistas/README.md](vistas/README.md) | **Planos UI** (elementos numerados por pantalla) |

---

## 1. Respuestas rápidas

| Pregunta | Respuesta corta |
| --- | --- |
| ¿Dónde **pide el viaje el cliente**? | Orquestador: [apps/mobile/src/screens/ClientDashboard.tsx](../apps/mobile/src/screens/ClientDashboard.tsx). Hoja «¿Dónde te llevará tu chofer para remplazo?»: [apps/mobile/src/components/request/HomeRequestSheet.tsx](../apps/mobile/src/components/request/HomeRequestSheet.tsx). Envío: mutación `api.services.createService` en [packages/backend/convex/services.ts](../packages/backend/convex/services.ts). |
| ¿Hay `RequestTripScreen`? | **No.** La app no usa rutas URL; cambia con estado (`menuSection`, `flowStep`, modales). |
| ¿Entrada de la app? | [apps/mobile/App.tsx](../apps/mobile/App.tsx) → [apps/mobile/src/screens/HomeScreen.tsx](../apps/mobile/src/screens/HomeScreen.tsx) |
| ¿Panel interno? | [apps/web-admin/src/App.tsx](../apps/web-admin/src/App.tsx) + sidebar (`AdminSection` en [apps/web-admin/src/components/AdminNav.tsx](../apps/web-admin/src/components/AdminNav.tsx)) |
| ¿Web pública? | Carpetas bajo [apps/landing-page/app/](../apps/landing-page/app/) (`page.tsx` por URL) |

---

## 2. App móvil — cómo se navega

No hay árbol de rutas URL. Árbol lógico (archivos enlazados):

| Paso | Archivo |
| --- | --- |
| Raíz | [apps/mobile/App.tsx](../apps/mobile/App.tsx) |
| Sin sesión | [apps/mobile/src/screens/SignInScreen.tsx](../apps/mobile/src/screens/SignInScreen.tsx) |
| Con sesión | [apps/mobile/src/screens/HomeScreen.tsx](../apps/mobile/src/screens/HomeScreen.tsx) envuelto en [apps/mobile/src/components/SystemRequirementsGate.tsx](../apps/mobile/src/components/SystemRequirementsGate.tsx) |
| Inscripción chofer | [apps/mobile/src/screens/DriverRegisterScreen.tsx](../apps/mobile/src/screens/DriverRegisterScreen.tsx) |
| Modo chofer | [apps/mobile/src/screens/DriverDashboard.tsx](../apps/mobile/src/screens/DriverDashboard.tsx) |
| Modo cliente | [apps/mobile/src/screens/ClientDashboard.tsx](../apps/mobile/src/screens/ClientDashboard.tsx) + [apps/mobile/src/components/ClientPendingRating.tsx](../apps/mobile/src/components/ClientPendingRating.tsx) |

**Cambio cliente ↔ chofer:** [apps/mobile/src/contexts/AppModeContext.tsx](../apps/mobile/src/contexts/AppModeContext.tsx)

**Etiqueta de pantalla en errores (`setAppErrorScreen`):** en [apps/mobile/src/screens/HomeScreen.tsx](../apps/mobile/src/screens/HomeScreen.tsx) → `client` \| `driver` \| `driver_register`

---

## 3. App móvil — modo cliente (pasajero)

**Contenedor:** [apps/mobile/src/screens/ClientDashboard.tsx](../apps/mobile/src/screens/ClientDashboard.tsx)

**Barra inferior:** [apps/mobile/src/components/client/ClientTabBar.tsx](../apps/mobile/src/components/client/ClientTabBar.tsx) (estado `menuSection` en `ClientDashboard`)

### 3.1 Barra inferior del cliente

| ID | Lo que ve el usuario | `menuSection` | Archivo |
| --- | --- | --- | --- |
| M-C01 | Pedir | `ciudad` | [apps/mobile/src/screens/ClientDashboard.tsx](../apps/mobile/src/screens/ClientDashboard.tsx) (§3.2) |
| M-C02 | Servicios (activos e historial) | `historial` | [apps/mobile/src/screens/ClientDashboard.tsx](../apps/mobile/src/screens/ClientDashboard.tsx) (`ClientServiceCard` ~L274) |
| M-C03 | Notificaciones | `notificaciones` | Desde Perfil. [apps/mobile/src/screens/ClientDashboard.tsx](../apps/mobile/src/screens/ClientDashboard.tsx) |
| M-C04a | Ayuda | `ayuda-hub` | [apps/mobile/src/screens/ClientHelpHubScreen.tsx](../apps/mobile/src/screens/ClientHelpHubScreen.tsx) |
| M-C04 | Ayuda (chat soporte) | `ayuda` | [apps/mobile/src/screens/SupportChatScreen.tsx](../apps/mobile/src/screens/SupportChatScreen.tsx) |
| M-C04b | Preguntas frecuentes | `preguntas` | [apps/mobile/src/screens/ClientFaqScreen.tsx](../apps/mobile/src/screens/ClientFaqScreen.tsx) |
| M-C05 | Seguridad | `seguridad` | [apps/mobile/src/screens/ClientSecurityScreen.tsx](../apps/mobile/src/screens/ClientSecurityScreen.tsx) |
| M-C06 | Perfil / Mi información | `configuracion` | [apps/mobile/src/screens/ClientSettingsScreen.tsx](../apps/mobile/src/screens/ClientSettingsScreen.tsx) o [apps/mobile/src/screens/ClientIdentityForm.tsx](../apps/mobile/src/screens/ClientIdentityForm.tsx) |

### 3.2 Flujo «pedir un servicio» (`menuSection === ciudad`)

**Orquestador:** [apps/mobile/src/screens/ClientDashboard.tsx](../apps/mobile/src/screens/ClientDashboard.tsx)

| Estado | Valores | Efecto |
| --- | --- | --- |
| `flowStep` | `compose` → `confirm` | Borrador → confirmar horas/tarifa y enviar |
| `addressSearchField` | `null` \| `origin` \| `destination` \| índice | Búsqueda con [apps/mobile/src/components/AddressAutocomplete.tsx](../apps/mobile/src/components/AddressAutocomplete.tsx) |
| `pinField` | `null` \| `origin` \| `destination` \| `home` | Pin en mapa |
| `requestingAnother` | boolean | Nuevo pedido si hay viajes activos |
| `selectedActiveServiceId` | id \| null | Detalle viaje activo en mapa |

```mermaid
flowchart TD
  A[M-C01 Home mapa] --> B[HomeRequestSheet]
  B -->|Buscar destino| C[Búsqueda dirección]
  B -->|Reciente / favorito| D{¿Origen listo?}
  C --> D
  D -->|Sí| E[flowStep confirm]
  D -->|No| C
  B -->|Pin en mapa| F[PinPickerScreen]
  F --> E
  E -->|Confirmar| G[createService]
  G --> M-C02 Mis servicios]
  A -->|Varios activos| H[Lista Tus servicios]
  H --> I[Mapa + ClientActiveTripSheet]
```

| ID | Paso / pantalla | Archivo (ruta completa) | Notas |
| --- | --- | --- | --- |
| M-C10 | Home: mapa + hoja «¿Dónde te llevará tu chofer para remplazo?» | [apps/mobile/src/components/request/HomeRequestSheet.tsx](../apps/mobile/src/components/request/HomeRequestSheet.tsx) | Layout: [apps/mobile/src/components/uber/MapScreenLayout.tsx](../apps/mobile/src/components/uber/MapScreenLayout.tsx) |
| M-C11 | Búsqueda de dirección | [apps/mobile/src/screens/ClientDashboard.tsx](../apps/mobile/src/screens/ClientDashboard.tsx) + [apps/mobile/src/components/AddressAutocomplete.tsx](../apps/mobile/src/components/AddressAutocomplete.tsx) | `addressSearchField !== null`. De y A: «No hay sugerencia en la provincia de Lima.» Si Google no confirma la zona, el mismo aviso. |
| M-C12 | Pin en el mapa | [apps/mobile/src/components/request/PinPickerScreen.tsx](../apps/mobile/src/components/request/PinPickerScreen.tsx) | `pinField !== null`. De y A: «Hercom todavía no opera Fuera de las provincias de Lima y el Callao.» |
| M-C13 | Permiso GPS | [apps/mobile/src/components/request/LocationAccessPrompt.tsx](../apps/mobile/src/components/request/LocationAccessPrompt.tsx) | Overlay |
| M-C14 | Confirmar horas / tarifa / pasajero | [apps/mobile/src/screens/ClientDashboard.tsx](../apps/mobile/src/screens/ClientDashboard.tsx) | [apps/mobile/src/components/request/ServiceSchedulePicker.tsx](../apps/mobile/src/components/request/ServiceSchedulePicker.tsx), [apps/mobile/src/components/ServiceScheduleNotice.tsx](../apps/mobile/src/components/ServiceScheduleNotice.tsx), borrador [apps/mobile/src/lib/clientRequestDraft.ts](../apps/mobile/src/lib/clientRequestDraft.ts) |
| M-C15 | Enviar solicitud | [apps/mobile/src/screens/ClientDashboard.tsx](../apps/mobile/src/screens/ClientDashboard.tsx) | `api.services.createService` → [packages/backend/convex/services.ts](../packages/backend/convex/services.ts) |
| M-C16 | Varios activos: «Tus servicios» | [apps/mobile/src/screens/ClientDashboard.tsx](../apps/mobile/src/screens/ClientDashboard.tsx) | Estrella con el número de ofertas en la esquina de cada tarjeta pendiente |
| M-C17 | Viaje activo en mapa | [apps/mobile/src/components/uber/ClientActiveTripSheet.tsx](../apps/mobile/src/components/uber/ClientActiveTripSheet.tsx) + tarjeta en [apps/mobile/src/screens/ClientDashboard.tsx](../apps/mobile/src/screens/ClientDashboard.tsx) | `selectedActiveServiceId` |

**Piezas del home (mismo flujo):**

| Archivo | Rol |
| --- | --- |
| [apps/mobile/src/components/request/HomeScrollSheet.tsx](../apps/mobile/src/components/request/HomeScrollSheet.tsx) | Animación hoja |
| [apps/mobile/src/components/request/HomeTripCard.tsx](../apps/mobile/src/components/request/HomeTripCard.tsx) | Tarjeta «¿Dónde te llevará tu chofer para remplazo?» |
| [apps/mobile/src/components/request/HomeServicesRail.tsx](../apps/mobile/src/components/request/HomeServicesRail.tsx) | Carril accesos rápidos |
| [apps/mobile/src/components/request/HomePlaceModals.tsx](../apps/mobile/src/components/request/HomePlaceModals.tsx) | Casa / favoritos |
| [apps/mobile/src/components/request/HomeSafetySection.tsx](../apps/mobile/src/components/request/HomeSafetySection.tsx) | Enlaces seguridad |
| [apps/mobile/src/components/HelpFab.tsx](../apps/mobile/src/components/HelpFab.tsx) | Ayuda flotante |
| [apps/mobile/src/lib/pickupLocation.ts](../apps/mobile/src/lib/pickupLocation.ts) | GPS recojo |
| [apps/mobile/src/lib/googlePlaces.ts](../apps/mobile/src/lib/googlePlaces.ts) | Places |

### 3.3 Tarjeta de servicio (`ClientServiceCard` dentro de `ClientDashboard`)

Definición: [apps/mobile/src/screens/ClientDashboard.tsx](../apps/mobile/src/screens/ClientDashboard.tsx) (~función `ClientServiceCard`, ~L274).

| ID | Overlay / modal | Archivo |
| --- | --- | --- |
| M-C20 | Elegir oferta de chofer | [apps/mobile/src/components/DriverOfferModal.tsx](../apps/mobile/src/components/DriverOfferModal.tsx) |
| M-C21 | Anticipo / cuenta chofer | [apps/mobile/src/components/AdvancePayoutModal.tsx](../apps/mobile/src/components/AdvancePayoutModal.tsx) |
| M-C22 | Chat del viaje | [apps/mobile/src/components/TripChatSheet.tsx](../apps/mobile/src/components/TripChatSheet.tsx) | Desde `assigned` hasta `arrived_pickup`. Al iniciar el viaje se cierra. |
| M-C22b | Llamada por internet | [apps/mobile/src/components/TripCallHost.tsx](../apps/mobile/src/components/TripCallHost.tsx) | Desde `assigned` hasta `arrived_pickup`. Al iniciar el viaje se cierra. Aviso de micrófono: [MicrophoneDisclosure.tsx](../apps/mobile/src/components/MicrophoneDisclosure.tsx) |
| M-C23 | Editar ruta | [apps/mobile/src/components/EditTripLocationsModal.tsx](../apps/mobile/src/components/EditTripLocationsModal.tsx) | Solo con el viaje asignado y antes del anticipo. Partida y destino se eligen por texto o en el mapa, con los mismos avisos del pedido. |
| M-C23b | Revisa el punto de partida | [apps/mobile/src/components/PickupReviewModal.tsx](../apps/mobile/src/components/PickupReviewModal.tsx) | Sale al pulsar **Confirmo anticipo**. |
| M-C24 | Compartir vivo | [apps/mobile/src/components/LiveTripMapModal.tsx](../apps/mobile/src/components/LiveTripMapModal.tsx) |
| M-C25 | Resumen post-viaje | [apps/mobile/src/components/TripSummaryModal.tsx](../apps/mobile/src/components/TripSummaryModal.tsx) |
| M-C26 | Extender horas | [apps/mobile/src/components/ExtendTripPanel.tsx](../apps/mobile/src/components/ExtendTripPanel.tsx) | Solo con el viaje en curso. Al llegar al destino ya no aparece. |
| M-C27 | Pago / saldo | [apps/mobile/src/components/TripPaymentMethodPicker.tsx](../apps/mobile/src/components/TripPaymentMethodPicker.tsx), [apps/mobile/src/components/ClientTripPaymentBreakdown.tsx](../apps/mobile/src/components/ClientTripPaymentBreakdown.tsx) | El cliente ve el saldo. El medio de pago del saldo lo confirma el chofer. |
| M-C28 | Cierre y valoración | [apps/mobile/src/components/RatingScreenFrame.tsx](../apps/mobile/src/components/RatingScreenFrame.tsx) + [apps/mobile/src/components/RateServiceStars.tsx](../apps/mobile/src/components/RateServiceStars.tsx) | Pie fijo: «Enviar valoración» |
| M-C29 | Cuenta regresiva del anticipo | [apps/mobile/src/components/AdvanceDeadlineNotice.tsx](../apps/mobile/src/components/AdvanceDeadlineNotice.tsx) | En la tarjeta del viaje asignado, mientras no hay anticipo |

### 3.4 Cuenta y legal

| ID | Vista | Archivo |
| --- | --- | --- |
| M-C30 | Completar identidad | [apps/mobile/src/screens/ClientIdentityForm.tsx](../apps/mobile/src/screens/ClientIdentityForm.tsx) |
| M-C31 | Mi información | [apps/mobile/src/screens/ClientSettingsScreen.tsx](../apps/mobile/src/screens/ClientSettingsScreen.tsx) | Incluye «Eliminar cuenta» |
| M-C31b | Eliminar cuenta | [apps/mobile/src/screens/DeleteAccountScreen.tsx](../apps/mobile/src/screens/DeleteAccountScreen.tsx) | Cliente y chofer |
| M-C32 | Términos / privacidad (modal) | [apps/mobile/src/components/LegalDocumentModal.tsx](../apps/mobile/src/components/LegalDocumentModal.tsx) |
| M-C33 | Centro seguridad | [apps/mobile/src/screens/ClientSecurityScreen.tsx](../apps/mobile/src/screens/ClientSecurityScreen.tsx) |
| M-C34 | Chat ayuda | [apps/mobile/src/screens/SupportChatScreen.tsx](../apps/mobile/src/screens/SupportChatScreen.tsx) |
| M-C34b | Preguntas frecuentes | [apps/mobile/src/screens/ClientFaqScreen.tsx](../apps/mobile/src/screens/ClientFaqScreen.tsx) |
| M-C35 | Shell cuenta (header menú) | [apps/mobile/src/components/AccountScreenShell.tsx](../apps/mobile/src/components/AccountScreenShell.tsx) |

### 3.5 Global cliente

| ID | Vista | Archivo | Montado en |
| --- | --- | --- | --- |
| M-C40 | Valorar / saldo pendiente | [apps/mobile/src/components/ClientPendingRating.tsx](../apps/mobile/src/components/ClientPendingRating.tsx) | [apps/mobile/src/screens/HomeScreen.tsx](../apps/mobile/src/screens/HomeScreen.tsx) |
| M-C41 | Splash carga | [apps/mobile/src/components/BrandSplash.tsx](../apps/mobile/src/components/BrandSplash.tsx) | Varios |
| M-C42 | Requisitos del teléfono | [apps/mobile/src/components/SystemRequirementsGate.tsx](../apps/mobile/src/components/SystemRequirementsGate.tsx) | Envuelve el dashboard cliente |
| M-C43 | Cámara o galería | [apps/mobile/src/components/PhotoSourceHost.tsx](../apps/mobile/src/components/PhotoSourceHost.tsx) | [apps/mobile/App.tsx](../apps/mobile/App.tsx) |
| M-C44 | Confirmar cambio de modo | [apps/mobile/src/components/ModeSwitchConfirmSheet.tsx](../apps/mobile/src/components/ModeSwitchConfirmSheet.tsx) | Desde [apps/mobile/src/components/DriverModeButton.tsx](../apps/mobile/src/components/DriverModeButton.tsx) |

---

## 4. App móvil — sesión y entrada

| ID | Vista | Archivo | Cuándo |
| --- | --- | --- | --- |
| M-00 | Login correo o Google | [apps/mobile/src/screens/SignInScreen.tsx](../apps/mobile/src/screens/SignInScreen.tsx) | [apps/mobile/App.tsx](../apps/mobile/App.tsx) `Unauthenticated` |
| M-00a | Correo y código de 6 dígitos | [apps/mobile/src/components/EmailSignInForm.tsx](../apps/mobile/src/components/EmailSignInForm.tsx) | |
| M-00b | Botón Google | [apps/mobile/src/components/GoogleSignInButton.tsx](../apps/mobile/src/components/GoogleSignInButton.tsx) | |
| M-00c | Fondo login | [apps/mobile/src/components/SignInScreenBackground.tsx](../apps/mobile/src/components/SignInScreenBackground.tsx) | |
| M-01 | Registro chofer pendiente (post-OAuth) | [apps/mobile/src/components/PendingRegistrationSubmit.tsx](../apps/mobile/src/components/PendingRegistrationSubmit.tsx) | Envuelve `HomeScreen` |
| M-01b | Guard sesión huérfana | [apps/mobile/src/components/AuthSessionGuard.tsx](../apps/mobile/src/components/AuthSessionGuard.tsx) | |
| M-02 | Raíz cliente/chofer | [apps/mobile/src/screens/HomeScreen.tsx](../apps/mobile/src/screens/HomeScreen.tsx) | Envuelve cada modo con el gate de requisitos |
| M-03 | Deep link recarga billetera | [apps/mobile/src/components/WalletCheckoutReturnListener.tsx](../apps/mobile/src/components/WalletCheckoutReturnListener.tsx) | [apps/mobile/src/lib/walletCheckoutReturn.ts](../apps/mobile/src/lib/walletCheckoutReturn.ts) |
| M-04 | Deep link compartir viaje | [apps/mobile/src/components/LiveShareLinkListener.tsx](../apps/mobile/src/components/LiveShareLinkListener.tsx) | |
| M-05 | Errores app (boundary) | [apps/mobile/src/components/AppErrorBoundary.tsx](../apps/mobile/src/components/AppErrorBoundary.tsx) | |
| M-06 | Puente errores → Convex | [apps/mobile/src/components/AppErrorBridge.tsx](../apps/mobile/src/components/AppErrorBridge.tsx) | |

---

## 5. App móvil — modo chofer

**Contenedor:** [apps/mobile/src/screens/DriverDashboard.tsx](../apps/mobile/src/screens/DriverDashboard.tsx)

**Tabs:** [apps/mobile/src/components/driver/DriverTabBar.tsx](../apps/mobile/src/components/driver/DriverTabBar.tsx) (`DriverTab`)

| ID | Tab | Archivo | Qué es |
| --- | --- | --- | --- |
| M-D01 | Servicio | [apps/mobile/src/components/driver/DriverServiceHome.tsx](../apps/mobile/src/components/driver/DriverServiceHome.tsx) | Mapa + [apps/mobile/src/components/ServiceCard.tsx](../apps/mobile/src/components/ServiceCard.tsx). **Navegación** aparece después de **Salir a recoger**. **Salir a recoger** se abre 3 horas antes del servicio. |
| M-D02 | Lista | [apps/mobile/src/components/driver/DriverRequestsTab.tsx](../apps/mobile/src/components/driver/DriverRequestsTab.tsx) | Ofertas / abiertos |
| M-D03 | Dinero | [apps/mobile/src/components/driver/DriverIncomeTab.tsx](../apps/mobile/src/components/driver/DriverIncomeTab.tsx) | Balance |
| M-D03b | Recarga MP | [apps/mobile/src/components/wallet/DriverWalletTopUpView.tsx](../apps/mobile/src/components/wallet/DriverWalletTopUpView.tsx) | `walletFlow === topup` |
| M-D03c | Transición wallet | [apps/mobile/src/components/wallet/WalletScreenTransition.tsx](../apps/mobile/src/components/wallet/WalletScreenTransition.tsx) | |
| M-D04 | Chats | [apps/mobile/src/components/driver/DriverChatsTab.tsx](../apps/mobile/src/components/driver/DriverChatsTab.tsx) | |
| M-D05 | Perfil | [apps/mobile/src/components/driver/DriverProfileTab.tsx](../apps/mobile/src/components/driver/DriverProfileTab.tsx) | [apps/mobile/src/components/DriverMyData.tsx](../apps/mobile/src/components/DriverMyData.tsx) |

| ID | Pantalla / hoja | Archivo | Notas |
| --- | --- | --- | --- |
| M-D10 | Checklist recojo | [apps/mobile/src/screens/ChecklistRecojoScreen.tsx](../apps/mobile/src/screens/ChecklistRecojoScreen.tsx) | |
| M-D10b | Fotos checklist | [apps/mobile/src/components/VehicleChecklistPhotos.tsx](../apps/mobile/src/components/VehicleChecklistPhotos.tsx) | |
| M-D11 | Radio ofertas | [apps/mobile/src/components/driver/DriverRadiusSheet.tsx](../apps/mobile/src/components/driver/DriverRadiusSheet.tsx) | |
| M-D12 | Seguridad chofer | [apps/mobile/src/components/driver/DriverSafetyCenterSheet.tsx](../apps/mobile/src/components/driver/DriverSafetyCenterSheet.tsx) | |
| M-D13 | Mapa vivo | [apps/mobile/src/components/LiveTripMapModal.tsx](../apps/mobile/src/components/LiveTripMapModal.tsx) | |
| M-D14 | Valorar cliente (modal) | [apps/mobile/src/screens/DriverDashboard.tsx](../apps/mobile/src/screens/DriverDashboard.tsx) + [apps/mobile/src/components/RatingScreenFrame.tsx](../apps/mobile/src/components/RatingScreenFrame.tsx) | El chofer indica cómo le pagó el cliente el saldo. |
| M-D15 | Resumen viaje | [apps/mobile/src/components/TripSummaryModal.tsx](../apps/mobile/src/components/TripSummaryModal.tsx) | |
| M-D16 | Toggle disponible | [apps/mobile/src/components/AvailabilityToggle.tsx](../apps/mobile/src/components/AvailabilityToggle.tsx) | |
| M-D17 | Config cobro chofer | [apps/mobile/src/components/DriverPayoutConfig.tsx](../apps/mobile/src/components/DriverPayoutConfig.tsx) | |
| M-D18 | Pedidos no disponibles | [apps/mobile/src/components/driver/DriverOrdersUnavailableBar.tsx](../apps/mobile/src/components/driver/DriverOrdersUnavailableBar.tsx) | Franja bajo el reloj |
| M-D19 | Completar datos de cobro | [apps/mobile/src/components/driver/DriverOrdersSheet.tsx](../apps/mobile/src/components/driver/DriverOrdersSheet.tsx) | Hoja «Completar información» |
| M-D22 | Requisitos del teléfono | [apps/mobile/src/components/SystemRequirementsGate.tsx](../apps/mobile/src/components/SystemRequirementsGate.tsx) | Envuelve el dashboard chofer |
| M-D23 | Confirmar cambio de modo | [apps/mobile/src/components/ModeSwitchConfirmSheet.tsx](../apps/mobile/src/components/ModeSwitchConfirmSheet.tsx) | |
| M-D24 | Banner pasajero | [apps/mobile/src/components/PassengerBanner.tsx](../apps/mobile/src/components/PassengerBanner.tsx) | Checklist y servicio |
| M-D25 | Deslizar para iniciar | [apps/mobile/src/components/SlideToConfirm.tsx](../apps/mobile/src/components/SlideToConfirm.tsx) | |
| M-D26 | Aviso de ubicación en segundo plano | [apps/mobile/src/components/BackgroundLocationDisclosure.tsx](../apps/mobile/src/components/BackgroundLocationDisclosure.tsx) | Antes del permiso del sistema, al iniciar el viaje |
| M-D27 | Llamada por internet | [apps/mobile/src/components/TripCallHost.tsx](../apps/mobile/src/components/TripCallHost.tsx) | Desde `assigned` hasta `arrived_pickup`. Al iniciar el viaje se cierra. |

| ID | Vista | Archivo |
| --- | --- | --- |
| M-D20 | Inscripción chofer | [apps/mobile/src/screens/DriverRegisterScreen.tsx](../apps/mobile/src/screens/DriverRegisterScreen.tsx) |
| M-D20b | Campos zona/distrito | [apps/mobile/src/components/DriverRegionFields.tsx](../apps/mobile/src/components/DriverRegionFields.tsx) |
| M-D21 | Retorno Checkout Pro | [apps/mobile/src/lib/walletCheckoutReturn.ts](../apps/mobile/src/lib/walletCheckoutReturn.ts) + [apps/mobile/src/components/WalletCheckoutReturnListener.tsx](../apps/mobile/src/components/WalletCheckoutReturnListener.tsx) |

---

## 6. Web interna

**Entrada:** [apps/web-admin/src/main.tsx](../apps/web-admin/src/main.tsx) → [apps/web-admin/src/App.tsx](../apps/web-admin/src/App.tsx)

| Rol | Archivo |
| --- | --- |
| Login | [apps/web-admin/src/components/SignInForm.tsx](../apps/web-admin/src/components/SignInForm.tsx) |
| Sesión | [apps/web-admin/src/components/AdminSessionManager.tsx](../apps/web-admin/src/components/AdminSessionManager.tsx) |
| Sidebar | [apps/web-admin/src/components/AdminSidebar.tsx](../apps/web-admin/src/components/AdminSidebar.tsx) |
| IDs de sección | [apps/web-admin/src/components/AdminNav.tsx](../apps/web-admin/src/components/AdminNav.tsx) |
| Estilos layout | [apps/web-admin/src/components/AdminLayout.tsx](../apps/web-admin/src/components/AdminLayout.tsx) |
| Error boundary | [apps/web-admin/src/components/AdminErrorBoundary.tsx](../apps/web-admin/src/components/AdminErrorBoundary.tsx) |
| CSS global | [apps/web-admin/src/index.css](../apps/web-admin/src/index.css) |

| ID | Menú | `AdminSection` | Vista principal | Sub-paneles (clic) |
| --- | --- | --- | --- | --- |
| W-01 | Choferes | `drivers` | [apps/web-admin/src/views/DriversView.tsx](../apps/web-admin/src/views/DriversView.tsx) | [apps/web-admin/src/components/DriverDossierPanel.tsx](../apps/web-admin/src/components/DriverDossierPanel.tsx), [apps/web-admin/src/components/DriverServicesHistory.tsx](../apps/web-admin/src/components/DriverServicesHistory.tsx), [apps/web-admin/src/components/ServiceLivePanel.tsx](../apps/web-admin/src/components/ServiceLivePanel.tsx) |
| W-02 | Moneda | `markets` | [apps/web-admin/src/views/MarketsView.tsx](../apps/web-admin/src/views/MarketsView.tsx) | `canManageMasters` |
| W-03 | Servicios | `services` | [apps/web-admin/src/views/ServicesView.tsx](../apps/web-admin/src/views/ServicesView.tsx) | [apps/web-admin/src/components/ServicesBoard.tsx](../apps/web-admin/src/components/ServicesBoard.tsx), [apps/web-admin/src/components/ServiceLivePanel.tsx](../apps/web-admin/src/components/ServiceLivePanel.tsx), [apps/web-admin/src/components/PaymentsPanel.tsx](../apps/web-admin/src/components/PaymentsPanel.tsx), [apps/web-admin/src/components/PayoutsPanel.tsx](../apps/web-admin/src/components/PayoutsPanel.tsx) |
| W-04 | Recargas | `topups` | [apps/web-admin/src/views/TopUpsView.tsx](../apps/web-admin/src/views/TopUpsView.tsx) | |
| W-05 | Promociones | `promotions` | [apps/web-admin/src/views/PromotionsView.tsx](../apps/web-admin/src/views/PromotionsView.tsx) | |
| W-06 | Cuentas staff | `accounts` | [apps/web-admin/src/views/AccountsView.tsx](../apps/web-admin/src/views/AccountsView.tsx) | `audience="staff"` |
| W-07 | Equipo y zonas | `team` | [apps/web-admin/src/views/TeamView.tsx](../apps/web-admin/src/views/TeamView.tsx) | |
| W-08 | Clientes | `clients` | [apps/web-admin/src/views/AccountsView.tsx](../apps/web-admin/src/views/AccountsView.tsx) | `audience="clients"` |
| W-09 | Premium / cotizaciones | `quotes` | [apps/web-admin/src/views/QuotesView.tsx](../apps/web-admin/src/views/QuotesView.tsx) | [apps/web-admin/src/components/QuoteOfferView.tsx](../apps/web-admin/src/components/QuoteOfferView.tsx), [apps/web-admin/src/components/QuoteRequirementView.tsx](../apps/web-admin/src/components/QuoteRequirementView.tsx), [apps/web-admin/src/components/QuotePdfPreview.tsx](../apps/web-admin/src/components/QuotePdfPreview.tsx) |
| W-10 | Chat usuarios | `support` | [apps/web-admin/src/views/SupportView.tsx](../apps/web-admin/src/views/SupportView.tsx) | |
| W-11 | Errores app | `errors` | [apps/web-admin/src/views/AppErrorsView.tsx](../apps/web-admin/src/views/AppErrorsView.tsx) | No `operations` |
| W-12 | Comentarios de valoración | `ratingTags` | [apps/web-admin/src/views/RatingTagsView.tsx](../apps/web-admin/src/views/RatingTagsView.tsx) | Solo admin completo; edita superadmin |

**Filtros región (varias vistas):** [apps/web-admin/src/components/AdminRegionFilters.tsx](../apps/web-admin/src/components/AdminRegionFilters.tsx)

---

## 7. Landing pública

Base: [apps/landing-page/app/](../apps/landing-page/app/)

Layout marketing: [apps/landing-page/app/(marketing)/layout.tsx](../apps/landing-page/app/(marketing)/layout.tsx)

| ID | URL | Página (`page.tsx`) | Componentes notables |
| --- | --- | --- | --- |
| L-01 | `/` | [apps/landing-page/app/(marketing)/page.tsx](../apps/landing-page/app/(marketing)/page.tsx) | [apps/landing-page/components/store-badges.tsx](../apps/landing-page/components/store-badges.tsx) |
| L-02 | `/nosotros` | [apps/landing-page/app/(marketing)/nosotros/page.tsx](../apps/landing-page/app/(marketing)/nosotros/page.tsx) | |
| L-03 | `/cliente` | [apps/landing-page/app/(marketing)/cliente/page.tsx](../apps/landing-page/app/(marketing)/cliente/page.tsx) | Redirige a `/viajes-corporativos` |
| L-04 | `/servicios` | [apps/landing-page/app/(marketing)/servicios/page.tsx](../apps/landing-page/app/(marketing)/servicios/page.tsx) | Redirige a `/viajes-corporativos` |
| L-05 | `/servicios/[slug]` | [apps/landing-page/app/(marketing)/servicios/[slug]/page.tsx](../apps/landing-page/app/(marketing)/servicios/[slug]/page.tsx) | Redirige a `/viajes-corporativos` |
| L-06 | `/viajes-corporativos` | [apps/landing-page/app/(marketing)/viajes-corporativos/page.tsx](../apps/landing-page/app/(marketing)/viajes-corporativos/page.tsx) | [apps/landing-page/components/corporate-quote-form.tsx](../apps/landing-page/components/corporate-quote-form.tsx) |
| L-07 | `/contactanos` | [apps/landing-page/app/(marketing)/contactanos/page.tsx](../apps/landing-page/app/(marketing)/contactanos/page.tsx) | Redirige a `/viajes-corporativos` |
| L-08 | `/cuidando-vidas` | [apps/landing-page/app/(marketing)/cuidando-vidas/page.tsx](../apps/landing-page/app/(marketing)/cuidando-vidas/page.tsx) | |
| L-09 | `/politica-de-privacidad` | [apps/landing-page/app/(marketing)/politica-de-privacidad/page.tsx](../apps/landing-page/app/(marketing)/politica-de-privacidad/page.tsx) | [packages/legal](../packages/legal) |
| L-09b | `/eliminar-cuenta` | [apps/landing-page/app/(marketing)/eliminar-cuenta/page.tsx](../apps/landing-page/app/(marketing)/eliminar-cuenta/page.tsx) | Pedido web de borrado de cuenta |
| L-10 | `/terminos-y-condiciones` | [apps/landing-page/app/(marketing)/terminos-y-condiciones/page.tsx](../apps/landing-page/app/(marketing)/terminos-y-condiciones/page.tsx) | |
| L-11 | `/terminos-pasajeros` | [apps/landing-page/app/(marketing)/terminos-pasajeros/page.tsx](../apps/landing-page/app/(marketing)/terminos-pasajeros/page.tsx) | |
| L-12 | `/terminos-choferes` | [apps/landing-page/app/(marketing)/terminos-choferes/page.tsx](../apps/landing-page/app/(marketing)/terminos-choferes/page.tsx) | |
| L-13 | `/live` | [apps/landing-page/app/live/page.tsx](../apps/landing-page/app/live/page.tsx) | |
| L-14 | `/live/[token]` | [apps/landing-page/app/live/[token]/page.tsx](../apps/landing-page/app/live/[token]/page.tsx) | [apps/landing-page/components/live/LiveTripViewer.tsx](../apps/landing-page/components/live/LiveTripViewer.tsx) |

**Globales:**

| Archivo |
| --- |
| [apps/landing-page/app/layout.tsx](../apps/landing-page/app/layout.tsx) |
| [apps/landing-page/app/providers.tsx](../apps/landing-page/app/providers.tsx) |
| [apps/landing-page/components/navbar.tsx](../apps/landing-page/components/navbar.tsx) |
| [apps/landing-page/components/footer.tsx](../apps/landing-page/components/footer.tsx) |

---

## 8. Checklist de corrección

Estado: `pendiente` \| `en curso` \| `revisado` \| `ok`

| ID | Vista | Archivo (enlace) | Estado | Notas |
| --- | --- | --- | --- | --- |
| M-C10 | Cliente pide viaje — home | [HomeRequestSheet.tsx](../apps/mobile/src/components/request/HomeRequestSheet.tsx) + [ClientDashboard.tsx](../apps/mobile/src/screens/ClientDashboard.tsx) | pendiente | |
| M-C14 | Confirma y envía | [ClientDashboard.tsx](../apps/mobile/src/screens/ClientDashboard.tsx) | pendiente | |
| M-C02 | Mis servicios | [ClientDashboard.tsx](../apps/mobile/src/screens/ClientDashboard.tsx) | pendiente | |
| M-C20 | Elegir chofer | [DriverOfferModal.tsx](../apps/mobile/src/components/DriverOfferModal.tsx) | pendiente | |
| M-D01 | Tab Servicio | [DriverServiceHome.tsx](../apps/mobile/src/components/driver/DriverServiceHome.tsx) | pendiente | |
| M-D10 | Checklist | [ChecklistRecojoScreen.tsx](../apps/mobile/src/screens/ChecklistRecojoScreen.tsx) | pendiente | |
| M-D03b | Recarga MP | [DriverWalletTopUpView.tsx](../apps/mobile/src/components/wallet/DriverWalletTopUpView.tsx) | pendiente | |
| W-01 | Choferes | [DriversView.tsx](../apps/web-admin/src/views/DriversView.tsx) | pendiente | |
| W-03 | Servicios admin | [ServicesView.tsx](../apps/web-admin/src/views/ServicesView.tsx) | pendiente | |
| L-06 | Cotización corporativa | [corporate-quote-form.tsx](../apps/landing-page/components/corporate-quote-form.tsx) | pendiente | |
| L-14 | Mapa vivo público | [LiveTripViewer.tsx](../apps/landing-page/components/live/LiveTripViewer.tsx) | pendiente | |

---

## 9. Mantenimiento

1. Nueva pantalla o archivo movido → actualizar la fila y el enlace `../…` desde `docs/`.
2. Cambio de menú admin → [AdminNav.tsx](../apps/web-admin/src/components/AdminNav.tsx) y [AdminSidebar.tsx](../apps/web-admin/src/components/AdminSidebar.tsx).
3. Nueva URL landing → nueva fila en §7 bajo [apps/landing-page/app/](../apps/landing-page/app/).

Si el documento y el código no coinciden, **manda el código** y luego este inventario.