# Flujo total y vistas

Vista ancha, cliente y chofer uno al lado del otro: [docs/4 FLUJO TOTAL Y VISTAS.html](4%20FLUJO%20TOTAL%20Y%20VISTAS.html). Ábrela en el navegador para ver el handshake completo.

Recorrido de la app móvil, de la entrada al cierre del viaje. A la izquierda va el **cliente**. A la derecha, el **chofer**. Cada paso nombra la vista que se ve y el permiso que abre otra vista.

El catálogo de pantallas sigue en [docs/3 INVENTARIO DE VISTAS.md](3%20INVENTARIO%20DE%20VISTAS.md). Los IDs `M-…` de ese inventario se usan aquí.

La app no tiene rutas URL. Cambia de vista con estado: sesión, modo, `menuSection`, estado del servicio y modales.

---

## 1. Entrada común

Las dos personas entran por el mismo login. Después el modo decide el tablero.

```mermaid
flowchart TD
  A[M-00 Login Google] --> B{¿Hay sesión?}
  B -->|No| A
  B -->|Sí| C[M-02 HomeScreen]
  C --> D{Modo}
  D -->|Cliente| E[M-C42 Requisitos del teléfono]
  D -->|Chofer| F[M-D22 Requisitos del teléfono]
  E --> G[M-C01 Home cliente]
  F --> H[M-D01 Servicio chofer]
```

| Paso | Cliente ve | Chofer ve |
| --- | --- | --- |
| Sin sesión | [SignInScreen.tsx](../apps/mobile/src/screens/SignInScreen.tsx) | La misma |
| Con sesión | [HomeScreen.tsx](../apps/mobile/src/screens/HomeScreen.tsx) | La misma |
| Antes del mapa | [SystemRequirementsGate.tsx](../apps/mobile/src/components/SystemRequirementsGate.tsx) título «Para pedir un viaje» | El mismo gate, título «Para empezar a operar» |

---

## 2. Permisos y las vistas que abren

Un permiso no es una sola pantalla. Primero aparece un aviso de Hercom, o la fila del gate. Después el diálogo del sistema, o los ajustes del teléfono si el permiso ya se negó.

```mermaid
flowchart LR
  subgraph Cliente
    C1[Para pedir un viaje] --> C2[Ubicación]
    C1 --> C3[GPS del teléfono]
    C2 --> C4[Diálogo del sistema o ajustes]
    C3 --> C4
    C5[Llamar] --> C6[Aviso de micrófono]
    C6 --> C7[Diálogo del sistema]
    C7 --> C8[Llamada por internet]
  end
  subgraph Chofer
    D1[Para empezar a operar] --> D2[Ubicación y GPS]
    D1 --> D3[Notificaciones]
    D1 --> D4[Sonido]
    D1 --> D5[No molestar]
    D1 --> D6[Ahorro de energía]
    D2 --> D7[Diálogo del sistema o ajustes]
    D3 --> D7
    D4 --> D7
    D5 --> D7
    D6 --> D7
    D8[Iniciar viaje] --> D9[Ubicación durante el viaje]
    D9 --> D10[Diálogo del sistema]
    D11[Llamar] --> D12[Aviso de micrófono]
    D12 --> D13[Diálogo del sistema]
  end
```

### 2.1 Cliente

| ID | Vista | Qué abre | Archivo |
| --- | --- | --- | --- |
| M-C42 | «Para pedir un viaje» | Filas Ubicación y GPS del teléfono | [SystemRequirementsGate.tsx](../apps/mobile/src/components/SystemRequirementsGate.tsx) |
| M-C13 | Pedido de ubicación en el home | Permitir, o Abrir ajustes si está bloqueada o el GPS está apagado | [LocationAccessPrompt.tsx](../apps/mobile/src/components/request/LocationAccessPrompt.tsx) |
| — | Diálogo del sistema de ubicación | Lo pide el teléfono, no Hercom | Permiso `ACCESS_FINE_LOCATION` |
| M-C22b | Aviso de micrófono | Aceptar o Ahora no, antes del diálogo del sistema | [MicrophoneDisclosure.tsx](../apps/mobile/src/components/MicrophoneDisclosure.tsx) |
| M-C22b | Llamada por internet | Desde que el viaje queda asignado hasta que se juntan e inicia el viaje | [TripCallHost.tsx](../apps/mobile/src/components/TripCallHost.tsx) |
| M-C43 | Cámara o galería | Al subir una foto | [PhotoSourceHost.tsx](../apps/mobile/src/components/PhotoSourceHost.tsx) |

### 2.2 Chofer

| ID | Vista | Qué abre | Archivo |
| --- | --- | --- | --- |
| M-D22 | «Para empezar a operar» | Ubicación, GPS, Notificaciones, Sonido, No molestar, Ahorro de energía | [SystemRequirementsGate.tsx](../apps/mobile/src/components/SystemRequirementsGate.tsx) |
| — | Ajustar | Abre los ajustes de sonido, No molestar, batería o GPS | [systemRequirements.ts](../apps/mobile/src/lib/systemRequirements.ts) |
| M-D26 | «Ubicación durante el viaje» | Aceptar o Ahora no, antes del permiso de segundo plano | [BackgroundLocationDisclosure.tsx](../apps/mobile/src/components/BackgroundLocationDisclosure.tsx) |
| — | Diálogo del sistema de ubicación en segundo plano | Lo pide el teléfono al aceptar el aviso | Permiso `ACCESS_BACKGROUND_LOCATION` |
| M-D27 | Aviso de micrófono y llamada | Igual que el cliente: desde la asignación hasta iniciar el viaje | [TripCallHost.tsx](../apps/mobile/src/components/TripCallHost.tsx) |
| M-D10b | Fotos del checklist | Cámara o galería | [VehicleChecklistPhotos.tsx](../apps/mobile/src/components/VehicleChecklistPhotos.tsx) |
| M-D20 | Inscripción | Fotos del brevete, selfie y vehículo | [DriverRegisterScreen.tsx](../apps/mobile/src/screens/DriverRegisterScreen.tsx) |

Sonido, No molestar y Ahorro de energía solo aparecen si esta APK puede leerlos. Si no se pueden medir, esas filas no se muestran.

---

## 3. Viaje, las dos vistas a la vez

Cada fila es el mismo momento. El estado del servicio es `services.status`.

```mermaid
flowchart TB
  subgraph Cliente
    C10[Pide el viaje] --> C11[Ve ofertas]
    C11 --> C12[Elige chofer y ve el código]
    C12 --> C13[Paga el anticipo]
    C13 --> C14[Espera al chofer]
    C14 --> C15[Muestra el código]
    C15 --> C16[Viaje en curso]
    C16 --> C17[Llegada y saldo]
    C17 --> C18[Valora el viaje]
  end
  subgraph Chofer
    D10[Ve la solicitud] --> D11[Envía oferta]
    D11 --> D12[Viaje asignado]
    D12 --> D13[Confirma el anticipo]
    D13 --> D14[Sale a recoger]
    D14 --> D15[Llega y pide el código]
    D15 --> D16[Inicia el viaje]
    D16 --> D17[Llega y finaliza]
    D17 --> D18[Valora al cliente]
  end
  C10 -.-> D10
  C11 -.-> D11
  C12 -.-> D12
  C13 -.-> D13
  C14 -.-> D14
  C15 -.-> D15
  C16 -.-> D16
  C17 -.-> D17
  C18 -.-> D18
```

| Estado | Cliente ve | Chofer ve |
| --- | --- | --- |
| Antes de pedir | M-C10 Home. Recojo, «¿Dónde te llevará tu chofer para remplazo?», Casa, favoritos y más. Luego «Introduce tu ruta»: De, A, **Continuar**. De y A usan el mismo aviso escrito «No hay sugerencia en la provincia de Lima.» y el mismo aviso de mapa «Hercom todavía no opera Fuera de las provincias de Lima y el Callao.» **Continuar** pide origen y destino con departamento y provincia. Luego **Buscar choferes**. Si elige «Otra persona», también pide nombre y teléfono · [HomeRequestSheet.tsx](../apps/mobile/src/components/request/HomeRequestSheet.tsx) | M-D02 Lista · [DriverRequestsTab.tsx](../apps/mobile/src/components/driver/DriverRequestsTab.tsx) |
| `pending` | Ofertas en la tarjeta. **Cancelar solicitud** · M-C20 [DriverOfferModal.tsx](../apps/mobile/src/components/DriverOfferModal.tsx) | Oferta enviada, espera la elección |
| `assigned` | Código, **Editar ruta** solo antes del anticipo, **Confirmo anticipo**, **Chat**, **Llamar**. Al anticipar sale **Revisa el punto de partida**. **Cancelar viaje** solo si aún no marcó el anticipo · M-C21 [AdvancePayoutModal.tsx](../apps/mobile/src/components/AdvancePayoutModal.tsx) · M-C23 [EditTripLocationsModal.tsx](../apps/mobile/src/components/EditTripLocationsModal.tsx) · M-C29 [AdvanceDeadlineNotice.tsx](../apps/mobile/src/components/AdvanceDeadlineNotice.tsx) | **Recibí** el anticipo. **Salir a recoger** solo desde 3 horas antes del servicio. Todavía no hay **Navegación**. Chat y llamada. Recordatorio 3 y 2 horas antes · [ServiceCard.tsx](../apps/mobile/src/components/ServiceCard.tsx) |
| `heading_to_pickup` | Chofer en camino. **Chat** y **Llamar** · M-C17 [ClientActiveTripSheet.tsx](../apps/mobile/src/components/uber/ClientActiveTripSheet.tsx) | **Llegué al punto de recojo**. **Navegación** hacia el origen, recién después de **Salir a recoger**. Chat y llamada |
| `arrived_pickup` | Código de seguridad. Chat y llamada hasta que inicia el viaje · [TripSecurityPin.tsx](../apps/mobile/src/components/uber/TripSecurityPin.tsx) | Código, M-D10 [ChecklistRecojoScreen.tsx](../apps/mobile/src/screens/ChecklistRecojoScreen.tsx), **Desliza para iniciar**. Chat y llamada hasta iniciar |
| `in_progress` | Ruta en vivo. **Compartir**. **Extender el servicio**. Sin chat ni llamada con el chofer · M-C24 [LiveTripMapModal.tsx](../apps/mobile/src/components/LiveTripMapModal.tsx) · M-C26 [ExtendTripPanel.tsx](../apps/mobile/src/components/ExtendTripPanel.tsx) | Viaje en curso. **Navegación** hacia el destino. **Llegué al destino final**. Si hay propuesta, **Propuesta de extensión**. Sin chat ni llamada con el cliente |
| `arrived_destination` | Llegada. **Falta pagar**. Ya no se puede extender | **Desliza para finalizar** |
| `finished` | Ve el saldo a cancelar y M-C28 valoración. El cliente no elige el medio de pago · [ClientPendingRating.tsx](../apps/mobile/src/components/ClientPendingRating.tsx) | M-D14 «Cierre del viaje»: el chofer indica cómo le pagó el cliente. M-D15 [TripSummaryModal.tsx](../apps/mobile/src/components/TripSummaryModal.tsx) |

El chat (M-C22) y la llamada (M-C22b / M-D27) van juntos: se abren cuando el viaje queda `assigned`, siguen mientras el chofer sale a recoger (`heading_to_pickup`) y mientras se juntan en el recojo (`arrived_pickup`). Cuando el chofer termina el checklist e inicia el viaje (`in_progress`), ya no hay chat ni llamada entre cliente y chofer. El micrófono pide el aviso de Hercom y después el permiso del sistema, la primera vez que alguien llama.

Si nadie toma el viaje, el servicio pasa a `unattended`. Si se cancela, pasa a `cancelled`.

**Editar ruta** solo aparece con el viaje asignado y antes del anticipo. Partida y destino se eligen por texto o en el mapa, con los mismos avisos del pedido. Cuando el chofer ya salió, la ruta queda fija. Al pulsar **Confirmo anticipo**, el cliente revisa el punto de partida. El aviso dice «Hercom no se responsabiliza por ingresar mal el dato de punto de partida.»

### Omitido en esta prueba

Estas dos reglas quedan escritas y no se implementan ahora.

- El cliente puede pedir un viaje sin DNI, nombres ni selfie. `requireClientIdentity` existe y no se usa.
- El chofer puede marcar llegada al recojo, a una parada o al destino sin estar cerca. El pendiente de producción pide «Aun no haz llegado al punto de partida» y «Aun no haz llegado al punto de llegada».

---

## 4. Fuera del viaje

| Momento | Cliente | Chofer |
| --- | --- | --- |
| Cuenta | M-C31 Mi información · M-C31b Eliminar cuenta | M-D05 Perfil · Eliminar cuenta |
| Ayuda | M-C04b preguntas frecuentes · M-C04 / M-C34 chat de soporte | M-D04 Chats |
| Seguridad | M-C05 / M-C33 | M-D12 centro de seguridad |
| Dinero | Saldo del viaje en la tarjeta | M-D03 Dinero · M-D03b recarga |
| Cambio de modo | M-C44 | M-D23 |

---

## 5. Cómo leer este flujo

1. Empieza por la entrada: login, modo y requisitos del teléfono.
2. Si una fila de permiso está pendiente, la siguiente vista es el diálogo del sistema o los ajustes. No se salta al mapa.
3. En el viaje, lee la misma fila en las dos columnas. El estado del servicio es el que une las dos pantallas.
4. Si este documento y el código no coinciden, manda el código y luego se corrige el documento.
