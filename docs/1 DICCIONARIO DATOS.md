# Diccionario de datos

Fuente: `packages/backend/convex/schema.ts`. Si este documento y el esquema no coinciden, manda el esquema.

## Cuántas tablas hay

**33 tablas** en la base de producción.

| Grupo | Cuántas | Qué son |
| --- | ---: | --- |
| Autenticación (Convex Auth) | 6 | Sesión, contraseña, tokens y límites de intentos. Hercom no las diseñó; las trae `@convex-dev/auth`. |
| Negocio | 27 | Usuarios, choferes, viajes, dinero, soporte y panel interno. Definidas en el esquema del proyecto. |

`users` es la tabla de personas. Convex Auth también la declara, y este proyecto la reemplaza para agregar rol, DNI y el resto de campos de negocio. Por eso se cuenta una sola vez, dentro de las 27 de negocio.

Además, Convex guarda archivos (selfies, PDFs, fotos del checklist, GeoJSON) en **File Storage**. No es una tabla del esquema. Un campo `v.id("_storage")` es el identificador de uno de esos archivos.

Toda fila, en cualquier tabla, tiene dos campos que Convex agrega solo:

| Campo | Tipo | Qué es |
| --- | --- | --- |
| `_id` | id de esa tabla | Identificador único de la fila. No se escribe a mano. |
| `_creationTime` | number | Momento en que se insertó la fila, en milisegundos desde 1970 (UTC). |

Convenciones de este documento:

- **Obligatorio** = la fila no se puede guardar sin ese campo. **Opcional** = puede no estar.
- Los tiempos (`…At`, `expirationTime`, `createdAt`) son milisegundos UTC, salvo que el campo diga otra cosa.
- Los montos son soles (PEN), salvo que el campo diga otra cosa.
- Un `id` apunta a otra tabla. Si esa fila se borra, el id queda colgando: el código tiene que comprobarlo.

## Inventario

| # | Tabla | Para qué existe |
| ---: | --- | --- |
| 1 | `authSessions` | Sesión abierta de una persona en un dispositivo. |
| 2 | `authAccounts` | Credencial de acceso (correo + contraseña, o teléfono). |
| 3 | `authRefreshTokens` | Token que renueva la sesión sin volver a pedir la clave. |
| 4 | `authVerificationCodes` | Código de un solo uso (verificación o enlace). |
| 5 | `authVerifiers` | Prueba PKCE de un inicio OAuth. |
| 6 | `authRateLimits` | Contador para frenar intentos repetidos de acceso. |
| 7 | `users` | Persona: cliente, chofer, admin, superadmin o RR. HH. |
| 8 | `savedPlaces` | Casa y favoritos de dirección de un cliente. |
| 9 | `adminDistrictScopes` | Distritos que un admin o un RR. HH. de zona puede ver. |
| 10 | `drivers` | Perfil operativo del chofer (vehículo, saldo de datos, zona, GPS). |
| 11 | `driverApplications` | Postulación para ser chofer, antes de aprobarla. |
| 12 | `services` | Un viaje pedido: origen, destino, tarifa, estado y tiempos. |
| 13 | `serviceOffers` | Oferta de precio de un chofer sobre un viaje pendiente. |
| 14 | `serviceExtensionRequests` | Pedido de horas extra mientras el viaje ya va en curso. |
| 15 | `payments` | Cobro del saldo del viaje (lo que falta después del adelanto). |
| 16 | `payouts` | Liquidación manual antigua de comisiones. Ya no es el flujo vigente. |
| 17 | `driverWallets` | Saldo en soles del chofer para pagar la comisión de Hercom. |
| 18 | `walletTopUpOrders` | Intento de recarga pagado con Mercado Pago, antes de acreditar. |
| 19 | `walletTransactions` | Cada recarga o descuento de comisión del saldo del chofer. |
| 20 | `notifications` | Aviso dentro de la app para un cliente o un chofer. |
| 21 | `serviceVehicleChecklists` | Revisión del auto al recoger al cliente. |
| 22 | `serviceRatings` | Estrellas al terminar: cliente califica al chofer y al revés. |
| 23 | `markets` | Tarifa, moneda y reglas del país (hoy Perú). |
| 24 | `districtPricingRules` | Tope de oferta o comisión distinto para un departamento, provincia o distrito. |
| 25 | `promotions` | Campaña de descuento por fechas y por zona. |
| 26 | `serviceTracking` | Punto GPS actual y rastro corto para compartir el viaje. |
| 27 | `serviceRouteArchives` | Ruta GPS completa del viaje, guardada 90 días. |
| 28 | `supportThreads` | Conversación de soporte entre una persona y operaciones. |
| 29 | `supportMessages` | Cada mensaje de esa conversación de soporte. |
| 30 | `serviceMessages` | Chat del viaje entre el cliente y el chofer asignado. |
| 31 | `appErrorReports` | Error o cierre inesperado reportado por la app móvil. |
| 32 | `corporateQuotes` | Cotización corporativa pedida desde la web o cargada a mano. |
| 33 | `adminLogs` | Registro de un error o una acción del panel interno. |

No existe una tabla `zones`. Las cinco zonas (Lima Norte, Lima Sur, Lima Este, Lima Centro-Oeste y Callao) están en código: `packages/backend/convex/data/limaZones.ts`. En la base solo se guarda el distrito de la persona o del recojo, y la zona se calcula al leer.

---

## 1. `authSessions`

Una fila por sesión activa. Si la persona cierra sesión o vence el tiempo, esa fila deja de servir.

| Campo | Obligatorio | Tipo | Qué es |
| --- | --- | --- | --- |
| `userId` | sí | id `users` | Persona dueña de la sesión. |
| `expirationTime` | sí | number | Momento en que la sesión deja de valer. |

Índice: `userId`.

## 2. `authAccounts`

Cómo entra la persona. Con correo y contraseña, `provider` es `password` y `providerAccountId` es el correo. El secreto es el hash, no la clave en claro.

| Campo | Obligatorio | Tipo | Qué es |
| --- | --- | --- | --- |
| `userId` | sí | id `users` | Persona a la que pertenece esta credencial. |
| `provider` | sí | string | Método de acceso (`password`, teléfono, etc.). |
| `providerAccountId` | sí | string | Identificador dentro de ese método. En clave, el correo. |
| `secret` | no | string | Hash de la contraseña. No es la clave que la persona escribe. |
| `emailVerified` | no | string | Marca de que el correo quedó verificado, si el proveedor la usa. |
| `phoneVerified` | no | string | Marca de que el teléfono quedó verificado, si el proveedor la usa. |

Índices: `userIdAndProvider` (`userId`, `provider`). `providerAndAccountId` (`provider`, `providerAccountId`).

## 3. `authRefreshTokens`

Permite alargar la sesión. El token padre existe cuando este token salió de otro.

| Campo | Obligatorio | Tipo | Qué es |
| --- | --- | --- | --- |
| `sessionId` | sí | id `authSessions` | Sesión que este token renueva. |
| `expirationTime` | sí | number | Momento en que el token deja de valer. |
| `firstUsedTime` | no | number | Primera vez que se usó. Sirve para detectar reuso. |
| `parentRefreshTokenId` | no | id `authRefreshTokens` | Token del que se derivó este, si lo hubo. |

Índices: `sessionId`. `sessionIdAndParentRefreshTokenId`.

## 4. `authVerificationCodes`

Código temporal de verificación. No es el código de 4 dígitos del viaje: ese vive en `services.securityCode`.

| Campo | Obligatorio | Tipo | Qué es |
| --- | --- | --- | --- |
| `accountId` | sí | id `authAccounts` | Credencial que se está verificando. |
| `provider` | sí | string | Mismo tipo de proveedor que en la cuenta. |
| `code` | sí | string | Código de un solo uso. |
| `expirationTime` | sí | number | Momento en que el código caduca. |
| `verifier` | no | string | Verificador asociado al flujo, si aplica. |
| `emailVerified` | no | string | Correo que este código da por verificado. |
| `phoneVerified` | no | string | Teléfono que este código da por verificado. |

Índices: `accountId`. `code`.

## 5. `authVerifiers`

Pieza interna de OAuth (PKCE). Hercom entra con correo y contraseña; estas filas aparecen si algún flujo OAuth las crea.

| Campo | Obligatorio | Tipo | Qué es |
| --- | --- | --- | --- |
| `sessionId` | no | id `authSessions` | Sesión ligada al intento, si ya existe. |
| `signature` | no | string | Firma del verificador. |

Índice: `signature`.

## 6. `authRateLimits`

Freno de intentos. Si alguien prueba muchas claves, `attemptsLeft` baja.

| Campo | Obligatorio | Tipo | Qué es |
| --- | --- | --- | --- |
| `identifier` | sí | string | A quién se le cuenta (correo, teléfono o IP, según el proveedor). |
| `lastAttemptTime` | sí | number | Último intento. |
| `attemptsLeft` | sí | number | Intentos que todavía puede hacer antes del bloqueo. |

Índice: `identifier`.

## 7. `users`

Una fila por persona. El rol decide qué puede hacer. Un chofer también tiene una fila en `drivers` (y, si todavía postula, una en `driverApplications`). Un cliente no tiene fila en `drivers`.

| Campo | Obligatorio | Tipo | Qué es |
| --- | --- | --- | --- |
| `name` | no | string | Nombre para mostrar en listas y en el panel. Puede armarse con los apellidos y el nombre. |
| `email` | no | string | Correo de acceso. Vacío solo en cuentas raras (anónimas o solo teléfono). |
| `phone` | no | string | Celular. En clientes peruanos se guarda a 9 dígitos. |
| `image` | no | string | URL de foto de perfil que entrega el proveedor de auth. No es la selfie de identidad. |
| `emailVerificationTime` | no | number | Momento en que el correo quedó verificado. |
| `phoneVerificationTime` | no | number | Momento en que el teléfono quedó verificado. |
| `isAnonymous` | no | boolean | `true` si la cuenta se creó sin identidad (flujo anónimo de Convex Auth). |
| `role` | sí | `client` \| `driver` \| `admin` \| `superadmin` \| `hr` \| `operations` | Qué es esta persona. `client` pide viajes. `driver` los ofrece. `admin` opera el panel según sus distritos. `superadmin` es gerencia: maestros, alta de equipo y edición de promociones. `operations` es operaciones (p. ej. `operaciones@hercom.com`): panel amplio sin moneda ni tipo de cambio; promociones y equipo solo lectura; sin errores de app. `hr` ve expedientes de choferes por zona. |
| `expoPushToken` | no | string | Token de Expo para avisos push del sistema en el celular. |
| `dni` | no | string | DNI declarado. En el panel se contrasta con RENIEC; aquí se guarda lo que la persona dijo. |
| `firstName` | no | string | Nombres. |
| `firstLastName` | no | string | Apellido paterno. |
| `secondLastName` | no | string | Apellido materno. |
| `selfieStorageId` | no | id `_storage` | Selfie de identidad. Un cliente la necesita para poder pedir un viaje. |
| `identityVerifiedAt` | no | number | Momento en que operaciones dio por verificada la identidad. Vacío = todavía no. |
| `yearsDrivingExperience` | no | number | Años manejando, copiados de la postulación del chofer. |
| `reniecDriverLookupCount` | no | number | Cuántas consultas RENIEC hizo esta persona desde la app de chofer. El tope operativo es 2. |
| `reniecDriverLookupBlockedUntil` | no | number | Hasta cuándo no puede volver a consultar RENIEC (bloqueo de 8 horas tras pasar el tope). |
| `firstTripsDiscountLimit` | no | number | Cuántos primeros viajes de este cliente llevan descuento. Si nunca se escribió, el sistema usa 3. |
| `firstTripsDiscountUsed` | no | number | Cuántos de esos cupos están ocupados ahora. Sube al crear un viaje y baja si se cancela o queda no atendido. |
| `firstTripsDiscountRate` | no | number | Porcentaje de ese descuento. `0.15` es 15%. No se suma a una campaña de fechas. Si faltaba, se escribe 0.15. |

Índices: `email`. `phone`. `by_dni` (`dni`).

## 8. `savedPlaces`

Direcciones guardadas del cliente. La mutación permite una casa (`home`) y hasta 4 favoritos (`favorite`). No van dentro de `users` para no reescribir la persona cada vez que cambia una dirección.

| Campo | Obligatorio | Tipo | Qué es |
| --- | --- | --- | --- |
| `userId` | sí | id `users` | Cliente dueño del lugar. |
| `kind` | sí | `home` \| `favorite` | Casa o favorito. |
| `label` | sí | string | Nombre que ve la persona. La casa suele decir «Casa». |
| `address` | sí | string | Dirección en texto, lista para mostrar. |
| `lat` | sí | number | Latitud. |
| `lng` | sí | number | Longitud. |
| `updatedAt` | sí | number | Última vez que se creó o se editó. |

Índice: `by_user` (`userId`).

## 9. `adminDistrictScopes`

Qué distritos ve un admin o un RR. HH. de zona. Una fila es un distrito. Si `district` va vacío, la fila significa toda la provincia.

`rrhh@hercom.com` y `ricardos@hercom.com` pueden no tener filas aquí: sin filas, el rol `superadmin` (y un `admin` sin filas) ve todo el panel. Un `hr` sin filas ve todos los expedientes. Con filas, solo ve esos distritos.

La zona (Lima Norte, etc.) no se guarda. Se deduce del distrito con `limaZones.ts`.

| Campo | Obligatorio | Tipo | Qué es |
| --- | --- | --- | --- |
| `userId` | sí | id `users` | Admin o RR. HH. al que se le asigna el distrito. |
| `countryCode` | sí | string | País. Hoy `PE`. |
| `department` | sí | string | Departamento. En operación: `Lima` o `Callao`. |
| `province` | sí | string | Provincia. En operación: `Lima` o `Callao`. |
| `district` | sí | string | Distrito. Cadena vacía = toda la provincia, no «sin distrito». |

Índice: `by_user` (`userId`).

## 10. `drivers`

El chofer ya aprobado y operativo. Hay una fila por usuario chofer (`userId` único en la práctica). El estado de la postulación no vive aquí: vive en `driverApplications`.

| Campo | Obligatorio | Tipo | Qué es |
| --- | --- | --- | --- |
| `userId` | sí | id `users` | Persona de este chofer. |
| `status` | sí | `available` \| `busy` \| `offline` | Si puede recibir ofertas, si ya va en un viaje, o si no está conectado. |
| `vehicle` | sí | objeto | Auto con el que trabaja. Ver campos abajo. |
| `licenseNumber` | sí | string | Número de licencia de conducir. |
| `licenseExpiry` | sí | number | Vencimiento de la licencia, en milisegundos. |
| `rating` | sí | number | Promedio de estrellas que le han puesto los clientes. |
| `totalTrips` | sí | number | Viajes acumulados que el sistema le cuenta. |
| `fullName` | no | string | Nombre completo para cobros (adelanto y saldo). |
| `dni` | no | string | DNI usado en los datos de cobro. Puede repetir el de `users`. |
| `yearsDrivingExperience` | no | number | Años manejando, en el perfil del chofer. |
| `yape` | no | string | Número o dato de Yape donde recibe el pago del cliente. |
| `plin` | no | string | Dato de Plin. |
| `bankAccount1` | no | string | Primera cuenta bancaria declarada. |
| `bankAccount2` | no | string | Segunda cuenta, si la dio. |
| `bankAccount3` | no | string | Tercera cuenta, si la dio. |
| `countryCode` | no | string | País de la zona donde opera. `PE`. |
| `department` | no | string | Departamento de operación. |
| `province` | no | string | Provincia de operación. |
| `district` | no | string | Distrito de operación. Con esto se sabe la zona Hercom. |
| `lastLat` | no | number | Última latitud que reportó la app, para ofrecer viajes cercanos. |
| `lastLng` | no | number | Última longitud. |
| `lastLocationAt` | no | number | Cuándo se guardó esa última ubicación. |
| `offerRadiusKm` | no | number | Radio en kilómetros en el que este chofer acepta ver viajes. No puede pasar el máximo del mercado. |
| `firearmsLicenseNumber` | no | string | Licencia de armas. Vacío = no declara. |
| `additionalLanguage1` | no | string | Primer idioma extra, además del castellano. |
| `additionalLanguage2` | no | string | Segundo idioma extra. |
| `additionalLanguage3` | no | string | Tercer idioma extra. |
| `additionalLanguage4` | no | string | Cuarto idioma extra. |
| `publicPhotoStorageId` | no | id `_storage` | Foto que el cliente ve junto a la oferta. |
| `aboutMe` | no | string | Texto breve que el cliente lee en la oferta. |

`vehicle`:

| Campo | Obligatorio | Tipo | Qué es |
| --- | --- | --- | --- |
| `make` | sí | string | Marca. |
| `model` | sí | string | Modelo. |
| `plate` | sí | string | Placa. |
| `year` | sí | number | Año del vehículo. |
| `color` | no | string | Color. |

Índices: `by_user` (`userId`). `by_status` (`status`).

## 11. `driverApplications`

La postulación. Sigue existiendo después de aprobarla: es el expediente (DNI, licencia, PDFs). `status` dice si operaciones ya decidió.

| Campo | Obligatorio | Tipo | Qué es |
| --- | --- | --- | --- |
| `userId` | sí | id `users` | Persona que postula. |
| `dni` | sí | string | DNI declarado en la postulación. |
| `firstName` | sí | string | Nombres. |
| `firstLastName` | sí | string | Apellido paterno. |
| `secondLastName` | sí | string | Apellido materno. |
| `sex` | sí | `M` \| `F` | Sexo declarado. |
| `birthDate` | no | string | Nacimiento en `YYYY-MM-DD`. Las postulaciones viejas pueden no tenerlo. |
| `licenseNumber` | sí | string | Número de licencia. |
| `licenseCategory` | sí | string | Categoría del brevete (A-I, A-IIa, etc.). |
| `drivingExperienceYears` | no | number | Años manejando, dichos por el postulante. |
| `licenseFormat` | no | `physical` \| `digital` | Si el brevete que adjuntó es físico o digital. |
| `licensePhotoIds` | sí | lista de id `_storage` | Fotos del brevete. Puede ser una lista vacía si adjuntó PDF. |
| `licensePdfId` | no | id `_storage` | PDF del brevete digital, si el formato es digital. |
| `vehicleBodyType` | no | `auto` \| `camioneta` | Tipo de vehículo que declara para el checklist de registro. |
| `culPdfId` | sí | id `_storage` | PDF del Certificado Único Laboral (MTPE). |
| `conductorRecordPdfId` | no | id `_storage` | PDF del récord del conductor (MTC). Las postulaciones viejas pueden no tenerlo. |
| `countryCode` | no | string | País donde quiere operar. |
| `department` | no | string | Departamento. Solo se acepta Lima o Callao. |
| `province` | no | string | Provincia. Solo Lima o Callao. |
| `district` | no | string | Distrito de una de las cinco zonas. |
| `status` | sí | `pending` \| `approved` \| `rejected` | Pendiente de revisión, aprobada o rechazada. |
| `submittedAt` | sí | number | Momento del envío. |
| `reviewedAt` | no | number | Momento en que operaciones aprobó o rechazó. |
| `personalDataConsentAt` | no | number | Momento en que marcó la autorización de datos personales. |
| `personalDataConsentText` | no | string | Texto de esa autorización, guardado tal como lo vio. |
| `reniecManualEntry` | no | boolean | `true` si escribió los nombres a mano porque la consulta de DNI no respondió. |
| `firearmsLicenseNumber` | no | string | Licencia de armas declarada en la postulación. |
| `additionalLanguage1` | no | string | Idioma extra 1. |
| `additionalLanguage2` | no | string | Idioma extra 2. |
| `additionalLanguage3` | no | string | Idioma extra 3. |
| `additionalLanguage4` | no | string | Idioma extra 4. |

Índices: `by_user`. `by_dni`. `by_status`.

## 12. `services`

Un viaje. Lo crea el cliente (app) o un admin (premium por teléfono o web). El estado recorre el recojo, el viaje y el cierre.

Estados de `status`:

| Valor | Qué significa |
| --- | --- |
| `pending` | Pedido, todavía sin chofer aceptado. |
| `assigned` | Hay chofer. Falta salir hacia el recojo o confirmar el adelanto, según el momento. |
| `heading_to_pickup` | El chofer va hacia el punto de recojo. |
| `arrived_pickup` | El chofer llegó al recojo. |
| `in_progress` | El cliente ya va a bordo. |
| `arrived_destination` | Llegaron al destino (o a la parada que tocaba). |
| `en_route` | Estado viejo. Se conserva para filas antiguas. No se usa en viajes nuevos. |
| `finished` | Viaje cerrado. |
| `unattended` | Pasó el tiempo (2 horas) y nadie lo tomó. No es una cancelación de la persona. |
| `cancelled` | Lo canceló el cliente o el personal. El motivo está en `closureReason`. |

Dirección (`origin`, `destination` y cada ítem de `extraDestinations`):

| Campo | Obligatorio | Tipo | Qué es |
| --- | --- | --- | --- |
| `address` | sí | string | Texto de la dirección, como lo ve la persona. |
| `lat` | sí | number | Latitud. |
| `lng` | sí | number | Longitud. |
| `countryCode` | no | string | País. Si no viene, el sistema asume `PE`. |
| `department` | no | string | Departamento. Hercom solo acepta Lima o Callao al crear el viaje. |
| `province` | no | string | Provincia. |
| `district` | no | string | Distrito. Con el del origen se sabe la zona del viaje. |

Campos del viaje:

| Campo | Obligatorio | Tipo | Qué es |
| --- | --- | --- | --- |
| `clientId` | sí | id `users` | Quien pidió el viaje. |
| `driverId` | no | id `drivers` | Chofer asignado. Vacío mientras está `pending`. |
| `origin` | sí | dirección | Dónde se recoge. |
| `destination` | sí | dirección | Destino principal. |
| `extraDestinations` | no | lista de direcciones | Paradas extra, en orden. |
| `currentStopIndex` | no | number | Parada activa durante el viaje. `0` es el destino principal. |
| `basePrice` | sí | number | Lo que paga el cliente sobre la tarifa de lista, ya con descuento si entró uno. |
| `catalogBasePrice` | no | number | Tarifa de lista, sin descuento. La oferta del chofer no puede bajar de esto. |
| `discountRate` | no | number | Descuento de este viaje. `0.15` es 15%. Vacío = este viaje no tiene descuento. |
| `discountKind` | no | `first_trips` \| `campaign` | Cuál descuento se usó. Solo uno. `first_trips` es el cupo del cliente. `campaign` es una promoción de fechas. |
| `promotionId` | no | id `promotions` | Campaña aplicada, si `discountKind` es `campaign`. |
| `promotionName` | no | string | Nombre de esa campaña, copiado para no depender de que la promoción siga igual. |
| `offeredPrice` | no | number | Tarifa que ofertó el chofer y el cliente aceptó. |
| `securityCode` | no | string | Código de 4 dígitos que comparten cliente y chofer para iniciar el viaje. |
| `totalPrice` | sí | number | Total del viaje que el sistema usa para el cobro. |
| `driverCommission` | sí | number | Comisión de Hercom que se descuenta del saldo del chofer. |
| `advanceAmount` | no | number | Adelanto del 25% sobre la tarifa aceptada. El cliente se lo paga al chofer antes de salir. |
| `advanceSentAt` | no | number | Momento en que el cliente dijo «ya envié el adelanto». |
| `advancePaymentMethod` | no | `cash` \| `yape` \| `plin` \| `card` | Medio de ese adelanto. |
| `advanceConfirmedAt` | no | number | Momento en que el chofer dijo que recibió el adelanto. |
| `serviceType` | no | `app` \| `premium` | `app` es autoservicio. `premium` lo carga operaciones. |
| `requestChannel` | no | `mobile_app` \| `web_comercial` \| `phone` | Por dónde entró el pedido. |
| `status` | sí | ver tabla de estados | En qué punto del viaje está. |
| `notes` | no | string | Nota libre del pedido. |
| `forSelf` | no | boolean | `true` si viaja quien lo pide. `false` si es para otra persona. Vacío = para el titular. |
| `passengerName` | no | string | Nombre de quien usa el servicio. |
| `passengerPhone` | no | string | Teléfono de quien usa el servicio. |
| `scheduledPickupAt` | no | number | Hora de inicio que eligió el cliente. No puede ser menos de 1 hora desde el pedido. Define si rige tarifa de día o nocturna. |
| `requestedAt` | sí | number | Momento en que se creó el pedido. |
| `assignedAt` | no | number | Momento en que quedó un chofer asignado. |
| `headingToPickupAt` | no | number | Momento en que el chofer salió hacia el recojo. |
| `arrivedPickupAt` | no | number | Momento en que llegó al recojo. |
| `checklistStartedAt` | no | number | Primera vez que abrió el checklist, antes de guardarlo. |
| `departedWithClientAt` | no | number | Momento en que salieron con el cliente a bordo. |
| `arrivedDestinationAt` | no | number | Momento en que llegaron al destino. |
| `finishedAt` | no | number | Momento del cierre. |
| `cancelledAt` | no | number | Momento de la cancelación o del cierre no atendido. |
| `closureReason` | no | `cancelled_by_client` \| `cancelled_by_staff` \| `unattended` | Por qué quedó `cancelled`. `unattended` aquí es el valor viejo; los cierres nuevos usan el estado `unattended` y dejan este campo vacío. |
| `serviceHours` | no | number | Horas contratadas. Empieza en el mínimo del mercado y crece si hay extensión. |
| `hourlyRateSnapshot` | no | number | Soles por hora que quedaron fijos al aceptar. Sirve para no cambiar un viaje ya creado si después se edita la tarifa. |
| `nightRateApplied` | no | boolean | `true` si la hora de inicio cayó en la franja nocturna. |
| `serviceEndsAt` | no | number | Fin del tiempo contratado. Se fija al iniciar el viaje con el cliente. |
| `extendedAt` | no | lista de number | Cada aviso de extensión de +1 hora, en orden. |
| `originChangedAt` | no | number | Momento en que el cliente cambió el recojo después de confirmar. |

Índices: `by_client`. `by_driver`. `by_status`. `by_driver_status` (`driverId`, `status`). `by_service_type`.

## 13. `serviceOffers`

Una oferta de un chofer sobre un viaje que sigue `pending`. Puede haber varias. Cuando el cliente acepta una, esa pasa a `accepted` y el precio se copia a `services.offeredPrice`.

| Campo | Obligatorio | Tipo | Qué es |
| --- | --- | --- | --- |
| `serviceId` | sí | id `services` | Viaje ofertado. |
| `driverId` | sí | id `drivers` | Chofer que oferta. |
| `offeredPrice` | sí | number | Soles que pide el chofer. No puede bajar de la tarifa de lista. |
| `status` | sí | `pending` \| `accepted` \| `rejected` | En espera, aceptada por el cliente, o descartada. |
| `createdAt` | sí | number | Momento de la oferta. |
| `respondedAt` | no | number | Momento en que se aceptó o se rechazó. |

Índices: `by_service`. `by_driver`. `by_service_status`. `by_service_driver`.

## 14. `serviceExtensionRequests`

Horas extra con el viaje ya en curso. El cliente propone un monto. El chofer acepta, rechaza o contraoferta.

| Campo | Obligatorio | Tipo | Qué es |
| --- | --- | --- | --- |
| `serviceId` | sí | id `services` | Viaje que se quiere alargar. |
| `clientId` | sí | id `users` | Cliente que propone. |
| `driverId` | sí | id `drivers` | Chofer que debe responder. |
| `extraHours` | sí | number | Horas que se sumarían. |
| `clientAmount` | sí | number | Soles que el cliente ofrece por ese tramo, ya con descuento si el viaje lo tenía. |
| `driverAmount` | no | number | Contraoferta del chofer. Solo tiene sentido si `status` es `countered`. |
| `status` | sí | `pending_driver` \| `countered` \| `accepted` \| `rejected` | Esperando al chofer, contraoferta hecha, aceptada o rechazada. |
| `createdAt` | sí | number | Momento de la propuesta. |
| `respondedAt` | no | number | Momento de la respuesta del chofer. |

Índices: `by_service`. `by_service_status`.

## 15. `payments`

El saldo del viaje: lo que el cliente le debe al chofer después del adelanto. Una fila por servicio.

| Campo | Obligatorio | Tipo | Qué es |
| --- | --- | --- | --- |
| `serviceId` | sí | id `services` | Viaje cobrado. |
| `clientId` | sí | id `users` | Cliente que paga. |
| `amount` | sí | number | Soles del saldo. |
| `method` | no | `cash` \| `yape` \| `plin` \| `card` | Medio con el que se pagó el saldo. |
| `status` | sí | `pending` \| `paid` | Si el saldo sigue pendiente o ya se dio por pagado. |
| `sameMethodAsAdvance` | no | boolean | `true` si el cliente dijo que el saldo fue por el mismo medio que el adelanto. |
| `clientPaidAt` | no | number | Momento en que el cliente confirmó que pagó el saldo. |
| `driverReceivedAt` | no | number | Momento en que el chofer confirmó que lo recibió. |
| `paidAt` | no | number | Momento en que el pago quedó cerrado como pagado. |

Índices: `by_service`. `by_client`. `by_status`.

## 16. `payouts`

Liquidación manual vieja de comisiones al chofer. El flujo vigente descuenta la comisión del saldo (`driverWallets` y `walletTransactions`). Estas filas se conservan por historia.

| Campo | Obligatorio | Tipo | Qué es |
| --- | --- | --- | --- |
| `driverId` | sí | id `drivers` | Chofer de la liquidación. |
| `accumulatedAmount` | sí | number | Comisión acumulada en el periodo. |
| `paidAmount` | sí | number | Parte ya liquidada. |
| `status` | sí | `pending` \| `paid` | Si la liquidación sigue abierta o ya se pagó. |
| `periodStart` | no | number | Inicio del periodo, si se guardó. |
| `periodEnd` | no | number | Fin del periodo, si se guardó. |
| `paidAt` | no | number | Momento del pago de la liquidación. |

Índices: `by_driver`. `by_status`. `by_driver_status`.

## 17. `driverWallets`

Una fila por chofer. `balance` es un caché: tiene que coincidir con la suma de recargas menos comisiones en `walletTransactions`. Puede quedar negativo hasta el piso (S/ -15).

| Campo | Obligatorio | Tipo | Qué es |
| --- | --- | --- | --- |
| `driverId` | sí | id `drivers` | Chofer dueño del saldo. |
| `balance` | no | number | Soles disponibles para cubrir la comisión de Hercom. |
| `tripCredits` | no | number | Viajes prepagados del modelo viejo. Ya no habilita ni cobra servicios. |
| `updatedAt` | sí | number | Última vez que se recalculó el saldo. |

Índice: `by_driver`.

## 18. `walletTopUpOrders`

Un intento de recarga con Mercado Pago (Checkout Pro). El saldo no sube hasta que esta fila pasa a `paid` y se escribe el movimiento en `walletTransactions`.

Los nombres `lyraOrderId` y `formToken` son heredados de un proveedor anterior. Hoy guardan la referencia externa y el id de preferencia de Mercado Pago.

| Campo | Obligatorio | Tipo | Qué es |
| --- | --- | --- | --- |
| `driverId` | sí | id `drivers` | Chofer que recarga. |
| `userId` | sí | id `users` | La misma persona, por el lado de `users`. |
| `amountPen` | sí | number | Soles que se van a acreditar si el pago sale bien. |
| `lyraOrderId` | sí | string | Referencia externa del cobro (nombre viejo del campo). |
| `formToken` | sí | string | Id de la preferencia de Mercado Pago (nombre viejo del campo). |
| `status` | sí | `pending` \| `paid` \| `failed` \| `expired` | Si el cobro sigue abierto, se acreditó, falló o venció. |
| `customerEmail` | no | string | Correo que se mandó a Mercado Pago. |
| `createdAt` | sí | number | Apertura del intento. |
| `updatedAt` | sí | number | Último cambio de estado. |
| `paidAt` | no | number | Momento en que Mercado Pago confirmó el pago. |

Índices: `by_lyra_order` (`lyraOrderId`). `by_driver`. `by_driver_status`.

## 19. `walletTransactions`

El libro del saldo. Cada fila es un movimiento. `amount` siempre es positivo: el tipo dice si suma o resta.

| Campo | Obligatorio | Tipo | Qué es |
| --- | --- | --- | --- |
| `driverId` | sí | id `drivers` | Chofer del movimiento. |
| `type` | sí | `top_up` \| `commission_debit` \| `trip_debit` | `top_up` acredita soles. `commission_debit` descuenta la comisión de un viaje. `trip_debit` es el modelo viejo por viajes, ya no se crea. |
| `amount` | sí | number | Soles del movimiento. En un `trip_debit` viejo era la cantidad de viajes, no soles. |
| `tripsPurchased` | no | number | Viajes del paquete, solo en movimientos viejos. |
| `packageId` | no | `trips_1` \| `trips_2` \| `trips_5` | Paquete viejo de recarga por viajes (S/30, S/50, S/100). |
| `pricePenPaid` | no | number | Soles pagados en una recarga. En `top_up` coincide con lo acreditado. |
| `tripsAfter` | no | number | Viajes que quedaban después, en el modelo viejo. |
| `balanceAfter` | no | number | Saldo en soles después de este movimiento. |
| `serviceId` | no | id `services` | Viaje cuya comisión se descontó. Vacío en una recarga. |
| `createdByUserId` | no | id `users` | Quién registró el movimiento, si no fue automático. |
| `note` | no | string | Nota libre. |
| `createdAt` | sí | number | Momento del movimiento. |

Índices: `by_driver`. `by_driver_created`. `by_type_created`. `by_service`.

## 20. `notifications`

Aviso dentro de la app. No es el push: el push usa `users.expoPushToken`. Esto es la bandeja que la persona abre en la app.

`type` dice el hecho. Los valores actuales:

| Valor | Qué avisa |
| --- | --- |
| `offer_received` | Llegó una oferta de chofer. |
| `trip_confirmed_driver` | Al chofer: el cliente lo eligió. |
| `trip_confirmed_client` | Al cliente: el viaje quedó confirmado. |
| `driver_heading_pickup` | El chofer va hacia el recojo. |
| `driver_arrived_pickup` | El chofer llegó al recojo. |
| `advance_confirmed` | El chofer confirmó el adelanto. |
| `advance_sent` | El cliente marcó que envió el adelanto. |
| `trip_route_updated` | Cambió el recojo o la ruta. |
| `trip_extended` | Se sumó tiempo al viaje. |
| `extension_requested` | El cliente pidió horas extra. |
| `extension_countered` | El chofer contraofertó la extensión. |
| `extension_accepted` | Se aceptó la extensión. |
| `extension_rejected` | Se rechazó la extensión. |
| `service_message` | Mensaje nuevo en el chat del viaje. |
| `support_reply` | Respuesta de soporte. |

| Campo | Obligatorio | Tipo | Qué es |
| --- | --- | --- | --- |
| `userId` | sí | id `users` | Quién debe ver el aviso. |
| `type` | sí | uno de los valores de arriba | Qué pasó. |
| `title` | sí | string | Título corto. |
| `message` | sí | string | Texto del aviso. |
| `serviceId` | no | id `services` | Viaje relacionado, si el aviso es de un viaje. |
| `readAt` | no | number | Momento en que la persona lo marcó leído. Vacío = no leído. |
| `createdAt` | sí | number | Momento del aviso. |

Índices: `by_user`. `by_user_created`.

## 21. `serviceVehicleChecklists`

Lo que el chofer registra del auto al recoger. Una fila por viaje en la fase `pickup`.

| Campo | Obligatorio | Tipo | Qué es |
| --- | --- | --- | --- |
| `serviceId` | sí | id `services` | Viaje revisado. |
| `driverId` | sí | id `drivers` | Chofer que hizo la revisión. |
| `phase` | sí | `pickup` | Momento del checklist. Hoy solo existe el recojo. |
| `hasVehicleDamage` | sí | boolean | Si marcó daños en el auto. |
| `damageNotes` | no | string | Texto de esos daños. |
| `damageMarks` | no | lista de marcas | Puntos sobre el dibujo del auto. Cada marca tiene `view` (`front`, `rear`, `side` o `diagram`) y `x`, `y` entre 0 y 1. |
| `hasPropertyCard` | sí | boolean | Si vio la tarjeta de propiedad. |
| `hasSoat` | sí | boolean | Si vio el SOAT. |
| `hasTechnicalInspection` | no | boolean | Si vio la revisión técnica. |
| `vehicleMake` | no | string | Marca anotada en el checklist. |
| `vehicleModel` | no | string | Modelo anotado. |
| `vehicleYear` | no | number | Año anotado. |
| `hasInsurance` | no | boolean | Si declaró otro seguro además del SOAT. |
| `insuranceNotes` | no | string | Nota de ese seguro. |
| `vehiclePhotos` | no | lista | Hasta 6 fotos. Cada una tiene `slot` (`front`, `rear`, `left`, `right`, `interior`, `odometer`) y `storageId` del archivo. |
| `checkedAt` | sí | number | Momento del primer guardado. |
| `updatedAt` | sí | number | Última edición. |

Índices: `by_service`. `by_driver`.

## 22. `serviceRatings`

Calificación al cerrar. Una fila por viaje. El cliente y el chofer pueden calificar en momentos distintos, por eso hay dos puntajes.

| Campo | Obligatorio | Tipo | Qué es |
| --- | --- | --- | --- |
| `serviceId` | sí | id `services` | Viaje calificado. |
| `clientId` | sí | id `users` | Cliente del viaje. |
| `driverId` | sí | id `drivers` | Chofer del viaje. |
| `score` | no | number | Estrellas del cliente hacia el chofer, de 1 a 5. |
| `comment` | no | string | Comentario del cliente. |
| `clientRatedAt` | no | number | Cuándo calificó el cliente. |
| `driverScore` | no | number | Estrellas del chofer hacia el cliente, de 1 a 5. |
| `driverComment` | no | string | Comentario del chofer. |
| `driverRatedAt` | no | number | Cuándo calificó el chofer. |
| `createdAt` | sí | number | Momento en que se abrió la fila. |

Índices: `by_service`. `by_driver`. `by_client`.

## 23. `markets`

Reglas comerciales de un país. Perú es una fila: moneda, tipo de cambio, tarifa de día, tarifa de noche y topes. Editarla no cambia viajes ya creados: esos copiaron `hourlyRateSnapshot`.

| Campo | Obligatorio | Tipo | Qué es |
| --- | --- | --- | --- |
| `countryCode` | sí | string | País. `PE`. |
| `name` | sí | string | Nombre del mercado, para el panel. |
| `currencyCode` | sí | string | Código de moneda. `PEN`. |
| `currencySymbol` | sí | string | Símbolo que se muestra. `S/`. |
| `usdExchangeRate` | sí | number | Cuántos soles vale 1 dólar. Ejemplo: `3.75`. |
| `hourlyRate` | sí | number | Soles por hora de día. |
| `nightRateEnabled` | no | boolean | Si la franja nocturna está activa. |
| `nightHourlyRate` | no | number | Soles por hora dentro de esa franja. |
| `nightStartHour` | no | number | Hora local (0 a 23) en que empieza la noche. Si falta, 23. |
| `nightEndHour` | no | number | Hora local en que termina. A esa hora ya rige el día. Si falta, 5. |
| `minServiceHours` | sí | number | Mínimo de horas que se pueden contratar. |
| `commissionRate` | sí | number | Comisión por defecto del país. El cobro real usa 25% (`0.25`) salvo que un distrito tenga otra regla. |
| `commissionRateFromHour3` | no | number | Comisión vieja desde la 3.ª hora. El cobro actual es un porcentaje plano. |
| `commissionRateFromHour8` | no | number | Comisión vieja desde la 8.ª hora. Igual, no se usa. |
| `commissionFromHour3` | no | number | Otro campo viejo del mismo esquema por tramos. |
| `commissionFromHour8` | no | number | Otro campo viejo del mismo esquema por tramos. |
| `maxDriverMarkupOverBase` | no | number | Tope de recargo del chofer sobre la tarifa base. `0.5` es +50%. |
| `maxDriverOfferDistanceKm` | no | number | Distancia máxima, en km, entre el recojo y el chofer para que pueda ofertar. |
| `active` | sí | boolean | Si este mercado se usa. |
| `createdAt` | sí | number | Alta de la fila. |
| `updatedAt` | sí | number | Última edición. |

Índice: `by_country` (`countryCode`).

## 24. `districtPricingRules`

Excepción local sobre el mercado: un departamento, y opcionalmente una provincia o un distrito, con otro tope de oferta o otra comisión.

| Campo | Obligatorio | Tipo | Qué es |
| --- | --- | --- | --- |
| `countryCode` | sí | string | País. `PE`. |
| `department` | sí | string | Departamento al que aplica. |
| `province` | no | string | Si está, la regla es solo de esa provincia. |
| `district` | no | string | Si está, la regla es solo de ese distrito. |
| `maxDriverOfferPrice` | no | number | Tope en soles de lo que el chofer puede ofertar. |
| `maxDriverMarkupOverBase` | no | number | Tope de recargo sobre la base, igual que en el mercado. |
| `commissionRate` | no | number | Comisión Hercom de esta zona. `0.25` es 25%. Si falta, se usa 25%. |
| `active` | sí | boolean | Si la regla está vigente. |
| `updatedAt` | sí | number | Última edición. |
| `updatedBy` | sí | id `users` | Admin que la guardó. |

Índice: `by_country_department` (`countryCode`, `department`).

## 25. `promotions`

Campaña de fechas (Navidad, Fiestas Patrias). No se suma al descuento de primeros viajes: un viaje usa uno o el otro. El porcentaje se copia al viaje en `services.discountRate`.

| Campo | Obligatorio | Tipo | Qué es |
| --- | --- | --- | --- |
| `name` | sí | string | Nombre interno. |
| `festivityLabel` | no | string | Nombre de la festividad, el que se puede mostrar. |
| `countryCode` | no | string | País. Las filas viejas sin este campo se tratan como `PE`. |
| `department` | sí | string | Departamento donde aplica. |
| `province` | no | string | Si está, solo esa provincia. |
| `district` | no | string | Si está, solo ese distrito. |
| `discountRate` | sí | number | Descuento. `0.25` es 25%, que es el tope. |
| `startsAt` | sí | number | Inicio de la vigencia. |
| `endsAt` | sí | number | Fin de la vigencia. |
| `active` | sí | boolean | Si operaciones la dejó encendida. Además tiene que caer en las fechas. |
| `createdAt` | sí | number | Alta. |
| `createdBy` | sí | id `users` | Admin que la creó. |

Índices: `by_active`. `by_country`. `by_department`.

## 26. `serviceTracking`

Dónde va el chofer ahora, para el mapa y para el enlace de «compartir viaje». Una fila por viaje. El rastro de aquí es el corto, el que se pinta en vivo. La ruta larga está en `serviceRouteArchives`.

| Campo | Obligatorio | Tipo | Qué es |
| --- | --- | --- | --- |
| `serviceId` | sí | id `services` | Viaje seguido. |
| `shareToken` | sí | string | Clave del enlace público. Quien la tiene ve el mapa sin ser el cliente. |
| `lat` | no | number | Última latitud. |
| `lng` | no | number | Última longitud. |
| `heading` | no | number | Rumbo en grados, si el GPS lo mandó. |
| `speed` | no | number | Velocidad, si el GPS la mandó. |
| `updatedAt` | no | number | Último punto recibido. |
| `trail` | sí | lista de puntos | Rastro reciente. Cada punto tiene `lat`, `lng` y `t` (milisegundos). |
| `trailFrozen` | no | boolean | `true` al terminar: ya no se recorta el rastro ni se acepta más GPS. |
| `createdAt` | sí | number | Alta del seguimiento. |

Índices: `by_service`. `by_share_token`.

## 27. `serviceRouteArchives`

Ruta GPS completa. Al finalizar se conserva 90 días y se puede exportar un GeoJSON a File Storage.

| Campo | Obligatorio | Tipo | Qué es |
| --- | --- | --- | --- |
| `serviceId` | sí | id `services` | Viaje de la ruta. |
| `status` | sí | `recording` \| `finalized` | Si todavía se están guardando puntos o ya se cerró. |
| `trail` | sí | lista de puntos | Puntos completos. Cada uno tiene `lat`, `lng` y `t`. |
| `archivedAt` | no | number | Momento del cierre de la ruta. |
| `expiresAt` | no | number | Momento en que se puede borrar (90 días después de finalizar). |
| `geoJsonStorageId` | no | id `_storage` | Archivo GeoJSON exportado. |
| `createdAt` | sí | number | Inicio de la grabación. |

Índices: `by_service`. `by_expires_at`.

## 28. `supportThreads`

Una conversación de soporte por persona de la app. Operaciones la ve en el panel.

| Campo | Obligatorio | Tipo | Qué es |
| --- | --- | --- | --- |
| `userId` | sí | id `users` | Persona de la app dueña del hilo. |
| `lastMessageAt` | sí | number | Fecha del último mensaje, para ordenar la bandeja. |
| `lastMessagePreview` | sí | string | Recorte del último mensaje, para la lista. |
| `unreadForAdmin` | sí | number | Mensajes que operaciones todavía no leyó. |
| `unreadForUser` | sí | number | Mensajes que la persona todavía no leyó. |
| `status` | sí | `open` \| `closed` | Si el hilo sigue abierto. |
| `createdAt` | sí | number | Apertura del hilo. |

Índices: `by_user`. `by_last_message`.

## 29. `supportMessages`

Cada mensaje de un hilo de soporte.

| Campo | Obligatorio | Tipo | Qué es |
| --- | --- | --- | --- |
| `threadId` | sí | id `supportThreads` | Hilo al que pertenece. |
| `authorId` | sí | id `users` | Quién lo escribió. |
| `authorRole` | sí | `user` \| `staff` | Si lo escribió la persona de la app o alguien del panel. |
| `body` | sí | string | Texto del mensaje. |
| `createdAt` | sí | number | Momento del envío. |

Índice: `by_thread` (`threadId`, `createdAt`).

## 30. `serviceMessages`

Chat de un viaje, solo entre el cliente y el chofer asignado. No es el soporte.

| Campo | Obligatorio | Tipo | Qué es |
| --- | --- | --- | --- |
| `serviceId` | sí | id `services` | Viaje del chat. |
| `authorId` | sí | id `users` | Quién lo escribió. |
| `authorRole` | sí | `client` \| `driver` | Lado desde el que se envió. |
| `body` | sí | string | Texto. |
| `createdAt` | sí | number | Momento del envío. |

Índice: `by_service` (`serviceId`, `createdAt`).

## 31. `appErrorReports`

Error o cierre que la app móvil reporta sola. Los datos de la persona se copian en la fila para poder diagnosticar aunque después cambie el perfil.

| Campo | Obligatorio | Tipo | Qué es |
| --- | --- | --- | --- |
| `userId` | no | id `users` | Persona con sesión, si la había. |
| `userName` | no | string | Nombre copiado en el momento del error. |
| `userEmail` | no | string | Correo copiado. |
| `userPhone` | no | string | Teléfono copiado. |
| `userDni` | no | string | DNI copiado. |
| `userRole` | no | string | Rol copiado (`client`, `driver`, etc.). |
| `deviceId` | sí | string | Identificador del aparato en la app. |
| `kind` | sí | `js_error` \| `boundary` \| `native_suspect` | Error de JavaScript, pantalla de error de React, o cierre que parece nativo. |
| `message` | sí | string | Mensaje del error. |
| `stack` | no | string | Pila técnica, si se pudo capturar. |
| `screen` | no | string | Pantalla de la app donde ocurrió. |
| `platform` | no | string | `ios` o `android`. |
| `deviceBrand` | no | string | Marca del celular. |
| `deviceModel` | no | string | Modelo del celular. |
| `osVersion` | no | string | Versión del sistema. |
| `appVersion` | no | string | Versión de la app Hercom. |
| `extra` | no | string | Detalle adicional en texto. |
| `createdAt` | sí | number | Momento del reporte. |

Índices: `by_createdAt`. `by_user`. `by_device`.

## 32. `corporateQuotes`

Pedido de cotización de una empresa, desde la landing o cargado a mano en el panel. Primero es el requerimiento. Después, si operaciones cotiza, se llenan los campos `quote…`.

| Campo | Obligatorio | Tipo | Qué es |
| --- | --- | --- | --- |
| `companyName` | sí | string | Razón social o nombre de la empresa. |
| `contactName` | sí | string | Persona de contacto. |
| `ruc` | no | string | RUC, 11 dígitos cuando viene. |
| `email` | sí | string | Correo de contacto. |
| `phone` | sí | string | Teléfono de contacto. |
| `city` | no | string | Ciudad escrita en el formulario, si vino. |
| `originDepartment` | no | string | Departamento de origen del servicio. |
| `originProvince` | no | string | Provincia de origen. |
| `originDistrict` | no | string | Distrito de origen. |
| `destinationDepartment` | no | string | Departamento de destino. |
| `destinationProvince` | no | string | Provincia de destino. |
| `destinationDistrict` | no | string | Distrito de destino. |
| `serviceStart` | no | string | Inicio pedido, en el texto o fecha que mandó el formulario. |
| `serviceEnd` | no | string | Fin pedido. |
| `driverCount` | no | number | Cuántos choferes pide. |
| `serviceHours` | no | number | Horas por servicio, si las indicó. |
| `source` | no | `web` \| `manual` | Si entró por la landing o lo cargó el panel. Vacío en filas viejas se lee como web. |
| `createdByUserId` | no | id `users` | Admin que lo cargó a mano. Vacío si vino de la web. |
| `detail` | sí | string | Texto libre del requerimiento. |
| `createdAt` | sí | number | Alta del requerimiento. |
| `emailSent` | sí | boolean | Si salió el correo de «recibimos tu requerimiento». |
| `quoteAmount` | no | number | Monto de la oferta, en soles. Vacío = todavía no hay cotización. |
| `driverProfiles` | no | lista | Perfiles ofrecidos. Cada ítem es `premium`, `corporativo`, `seguro` o `flota`. |
| `quoteDescription` | no | string | Texto de la oferta que se le manda al cliente. |
| `quotedAt` | no | number | Momento en que se armó la cotización. |
| `quoteOfferEmailSent` | no | boolean | Si el último envío de la oferta salió bien. |
| `quoteStatus` | no | `draft` \| `sent` \| `revising` \| `resent` | Borrador, enviada, el cliente pidió cambios, o reenviada. |
| `quoteSends` | no | lista | Historial de envíos. Cada uno tiene `sentAt`, `quoteAmount`, `resend` (si fue reenvío) y `ok` (si el correo salió). |

Índice: `by_createdAt`.

## 33. `adminLogs`

Bitácora del panel. La consola del navegador y los logs de Convex también muestran errores; esta tabla los deja guardados.

| Campo | Obligatorio | Tipo | Qué es |
| --- | --- | --- | --- |
| `actorId` | no | id `users` | Admin que estaba en sesión, si se conocía. |
| `action` | sí | string | Nombre corto de la acción o del fallo (`saveMarket`, `unhandled`, etc.). |
| `level` | sí | `info` \| `error` | Si es un dato o un error. |
| `message` | sí | string | Texto principal. |
| `detail` | no | string | Detalle técnico extra. |
| `createdAt` | sí | number | Momento del registro. |

Índice: `by_createdAt`.
