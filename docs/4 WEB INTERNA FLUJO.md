# Web interna (`apps/web-admin`): flujo de uso y operación

Documento de operación de la web interna de Hercom. Describe quién entra, qué ve cada rol, qué hace cada sección y cómo se configura la tarifa (incluida la nocturna).

Código: `apps/web-admin` (Vite + React). Datos: Convex (`packages/backend/convex`). Reglas de negocio: `docs/1 BUSINESS RULES DOCUMENT.md`. Tablas: `docs/2 DICCIONARIO DATOS.md`.

---

## 1. Acceso y sesión

1. La persona entra con **correo y contraseña** (`SignInForm`). No hay registro público: las cuentas del personal las crea un administrador completo (sección Cuentas de usuario).
2. Tras iniciar sesión, la web consulta `users.getAdminContext`:
   - Sin perfil en el sistema: tarjeta «no hay perfil».
   - Con perfil pero sin rol de personal (por ejemplo, un cliente): tarjeta «sin permisos».
   - Con rol `superadmin`, `admin` o `hr`: entra al panel.
3. Política de sesión:
   - Se cierra tras **30 minutos sin actividad**. A los 28 minutos aparece un aviso para continuar.
   - Duración máxima absoluta: **12 horas**, aunque haya actividad.

---

## 2. Roles y qué ve cada uno

| Rol | Cómo se reconoce | Qué ve |
| --- | --- | --- |
| Administrador completo | `superadmin`, o `admin` sin `adminDistrictScopes` | Todas las secciones |
| Administrador de zona | `admin` con `adminDistrictScopes` | Choferes, Servicios, Clientes y Chat con usuarios, filtrados por el distrito de origen del servicio (distrito vacío = toda la provincia) |
| RR. HH. | `hr` | Solo Choferes (puede editar los extras de RR. HH.; no ve saldos ni finanzas) |

### 2.1 Admins de zona de Lima

Las zonas se asignan por distrito en `adminDistrictScopes`. Un admin de zona ve a los choferes según el distrito con el que se inscribieron, y los servicios según el distrito del recojo. Los combos de **Choferes** y **Servicios** solo ofrecen los distritos de su zona.

| Cuenta | Zona | Distritos |
| --- | --- | --- |
| `lima.norte@hercom.com` | Lima Norte | 8: Ancón, Carabayllo, Comas, Independencia, Los Olivos, Puente Piedra, San Martín de Porres, Santa Rosa |
| `lima.sur@hercom.com` | Lima Sur | 14: Barranco, Chorrillos, Lurín, Miraflores, Pachacámac, Pucusana, Punta Hermosa, Punta Negra, San Bartolo, San Juan de Miraflores, Santa María del Mar, Santiago de Surco, Villa El Salvador, Villa María del Triunfo |
| `lima.este@hercom.com` | Lima Este | 8: Ate, Chaclacayo, Cieneguilla, El Agustino, La Molina, Lurigancho-Chosica, San Juan de Lurigancho, Santa Anita |
| `lima.centro@hercom.com` | Lima Centro-Oeste | 13: Breña, Cercado de Lima, Jesús María, La Victoria, Lince, Magdalena del Mar, Pueblo Libre, Rímac, San Borja, San Isidro, San Luis, San Miguel, Surquillo |
| `callao@hercom.com` | Callao | 6: Bellavista, Callao, Carmen de la Legua Reynoso, La Perla, La Punta, Ventanilla |

Los cinco admins operativos comparten la misma clave de acceso (definida por operaciones; no va en el repositorio). Para recrearlas o cambiarla:

`npx convex run zoneAdmins:ensureHercomZoneAdmins --prod '{"password":"..."}'`

- Las 4 zonas de Lima suman los 43 distritos de Lima Metropolitana, sin repetir ninguno. La definición está en `packages/backend/convex/data/limaZones.ts`.
- El catálogo de inscripción del chofer (`PERU_DISTRICTS` → "Lima|Lima") tiene los mismos 43 nombres. Se añadieron Lurín, Pachacámac, Pucusana, Punta Hermosa, Punta Negra y Lurigancho-Chosica, y "Lima" pasó a llamarse **Cercado de Lima**.
- Los choferes de Callao los ve solo el admin `callao@hercom.com` (o un administrador completo).
- Crear una cuenta nueva o cambiar zonas: Cuentas de usuario → Crear admin. Los botones «Lima Norte», «Lima Sur», «Lima Este», «Lima Centro-Oeste» y «Callao» agregan todos sus distritos de una vez. La columna **Zona** del listado muestra cuántos distritos tiene cada admin.
- Verificación de cobertura: `npx convex run zoneAdmins:coverageReport --prod`.

Las operaciones sensibles (mercados, recargas, promociones, cuentas, cotizaciones, errores, pagos y payouts) exigen administrador completo en el backend (`requireFullAdmin`), no solo ocultar el botón en la pantalla.

---

## 3. Menú (secciones)

| Sección | Para quién | Qué hace |
| --- | --- | --- |
| Choferes | Completo, zona, RR. HH. | Postulaciones, aprobación, expediente |
| Moneda y tipo de cambio | Completo | Tarifas por país (día y nocturna), cambio de moneda, recargo del chofer, radio de ofertas, reglas por distrito |
| Servicios | Completo, zona | Tablero de viajes, en ruta ahora, pagos y payouts |
| Recargas | Completo | Recargas de saldo de choferes |
| Promociones | Completo | Campañas de descuento por región y fechas |
| Cuentas de usuario | Completo | Personal (admin, RR. HH.) y clientes |
| Clientes | Completo, zona | Listado de clientes |
| Servicios premium | Completo | Cotizaciones corporativas (requerimiento → oferta → envío por correo) |
| Chat con usuarios | Completo, zona | Soporte por hilos, con contador de no leídos |
| Errores de app | Completo | Errores reportados por las apps |

---

## 4. Flujo por sección

### 4.1 Choferes

1. Lista de choferes con filtros. Las **postulaciones pendientes** se muestran junto a los choferes ya activos.
2. Al abrir una persona se ve su **expediente**:
   - Consulta de DNI (`verificape.lookupDni`) y de licencia (`factiliza.lookupLicense`).
   - Datos del vehículo y documentos.
3. **Aprobar** (`driverApplications.approve`) o **rechazar** (`driverApplications.reject`).
   - No se puede aprobar a un menor de 18 años ni a quien no tenga fecha de nacimiento.
   - Si falla, queda registro en `adminLogs`.
4. **Extras de RR. HH.** (`updateHrProfileExtras`): licencia de armas e idiomas (4). Los pueden editar `hr` y administradores.
5. Solo el administrador completo ve el **saldo de billetera** del chofer (`driverWallets.listForAdmin`).
6. **Historial de servicios** del chofer (`services.listHistoryForDriverAdmin`).

### 4.2 Moneda y tipo de cambio (mercados)

Una pestaña por país. Aquí vive toda la configuración de tarifas.

| Campo | Editable | Valor actual (Perú) |
| --- | --- | --- |
| Moneda, símbolo y tipo de cambio por USD | Sí | PEN, S/ |
| Tarifa por hora de día | No (fija) | S/40 |
| **Tarifa nocturna** (activar, tarifa, desde, hasta) | **Sí** | **S/50, 23:00 → 05:00** |
| Recargo máximo del chofer sobre la lista | Sí | 50% |
| Radio de ofertas (km) | Sí | 10 |
| Mercado activo | Sí | Sí |
| Horas mínimas de contratación | No (fija) | 2 |
| Comisión de plataforma | No (fija) | 25% |

#### Cómo cambiar la tarifa nocturna

1. Entrar como administrador completo → **Moneda y tipo de cambio** → pestaña del país.
2. En el bloque **Tarifa nocturna**:
   - Marcar o desmarcar **Tarifa nocturna** para activarla o apagarla.
   - Escribir la tarifa por hora (por ejemplo `50`).
   - Elegir **Desde** y **Hasta** (hora local, 0 a 23).
3. Revisar el resumen que aparece debajo («de 23:00 a 05:00 · mínimo 2 h = S/100»).
4. **Guardar**.

Reglas del formulario (las valida también el backend, `markets.validateNightRate`):

- Con la tarifa nocturna activa, la tarifa debe ser mayor que 0.
- Desde y Hasta son horas enteras entre 0 y 23.
- Desde y Hasta no pueden ser iguales.
- La franja puede cruzar la medianoche (23 → 5) o no (por ejemplo 8 → 14).
- Desde es inclusivo y Hasta es exclusivo: con 23 → 5 cuentan 23, 0, 1, 2, 3 y 4. A las 05:00 ya rige la tarifa de día.

Cómo se aplica (RN-066):

- Se decide con la **hora de inicio** que el cliente elige al pedir (`scheduledPickupAt`), en la zona horaria del país (`America/Lima`). No importa a qué hora hizo el pedido.
- La tarifa nocturna rige **todo el servicio**, también las horas extra, aunque el viaje termine de día.
- Ejemplo con 2 horas: inicio a las 22:59 = S/80; a las 23:00 = S/100; a las 04:59 = S/100; a las 05:00 = S/80.
- El cambio vale para los **servicios nuevos**. Los ya creados conservan su tarifa (`hourlyRateSnapshot`).
- Qué ven en la app:
  - **Cliente**: al elegir la hora, una línea «Tarifa nocturna S/50/h · mínimo 2h = S/100». En su viaje ve «Inicio del servicio: …» y el aviso de tarifa nocturna.
  - **Chofer**: en la lista de solicitudes, cada tarjeta muestra «Inicio …» y «Tarifa nocturna S/50/h». La hoja de oferta y el viaje activo repiten el aviso.
  - **Web interna**: Servicios muestra la columna «Inicio del servicio» con la etiqueta «Nocturna S/50/h», y la ficha del servicio muestra la tarifa por hora.
  - Solo los servicios creados con la versión nueva de la app llevan la marca de tarifa nocturna (`services.nightRateApplied`).
- La app del cliente lee estos valores en vivo (`markets.getPublicPricing`) y muestra «Tarifa nocturna S/50/h» bajo la hora elegida. No hace falta publicar una versión nueva de la app para cambiar la franja o el monto.
- El servidor recalcula el precio. Si la app envía una tarifa menor que la vigente, rechaza la solicitud y pide actualizar.

**Reglas por distrito** (`DistrictPricingRulesPanel`, debajo del mercado): por departamento, provincia o distrito se puede fijar tope de oferta del chofer (`maxDriverOfferPrice`), tope de recargo sobre la lista (`maxDriverMarkupOverBase`) y comisión. No cambian la tarifa por hora.

Si el mercado no existe o está inactivo, el backend usa los valores por defecto (S/40, 2 h, 25%) y **no aplica tarifa nocturna**.

### 4.3 Servicios

1. **Tablero** (`ServicesBoard`, `services.listAllForAdmin`) con filtros por región, estado, tipo de servicio (app o premium) y canal de solicitud. Columnas: fecha y hora del pedido, **inicio del servicio** (con etiqueta «Nocturna» si aplica), tarifa, comisión, anticipo y código de seguridad.
2. **En ruta ahora** (`serviceTracking.listLiveForAdmin`): viajes en curso con mapa en vivo (`LiveTripMap`, Leaflet).
3. **Ficha del servicio** (`TripReviewFacts`):
   - Línea de tiempo: pidió, ofertó, eligió, anticipo, salió, llegó, checklist, inicio, extensiones, fin.
   - **Inicio programado**: la hora que eligió el cliente.
   - **Tarifa por hora**: S/40 o S/50 según la franja.
   - Tiempo pedido y tiempo ejecutado.
   - Calificaciones cliente → chofer y chofer → cliente.
   - Archivo GeoJSON de la ruta.
4. Solo administrador completo:
   - **Pagos** (`payments.markPaid`): marca como cobrado el saldo del cliente. Siempre es efectivo.
   - **Payouts** (`payouts.markPaid`): liquidación manual legacy (en el modelo de saldo prepago no se genera automáticamente).

Cómo comprobar un cobro nocturno: abrir la ficha, mirar **Inicio programado** (entre 23:00 y 04:59) y **Tarifa por hora** (S/50).

### 4.4 Recargas

- Lista las recargas de saldo de choferes (`driverWallets.listTopUpsForAdmin`) con filtros de periodo (hoy, semana, mes, todo), estado y búsqueda.
- Las recargas con Mercado Pago (S/10 a S/500, Checkout Pro) están en `docs/3 MERCADOPAGO RECARGA BILLETERA.md`.

### 4.5 Promociones

1. Crear campaña (`promotions.create`): nombre, festividad, departamento / provincia / distrito, porcentaje y fechas.
2. Tope de descuento: **25%** sobre la lista (RN-063). Hercom absorbe el descuento y el chofer mantiene su neto.
3. La vista previa calcula sobre una lista de S/80 (`promotions.previewPricing`).
4. Activar o pausar (`setActive`) y eliminar (`remove`).
5. Primeros viajes: 3 viajes al 15% por cliente, sin sumarse a una campaña (RN-064).

### 4.6 Cuentas de usuario y Clientes

- **Cuentas de usuario** tiene dos audiencias: personal y clientes.
- Solo el administrador completo crea usuarios admin y RR. HH. (`createAdminUser`, `createHrUser`). `setRole` no asigna admin ni hr.
- **Clientes**: listado con el contexto de cada cliente. Un administrador de zona solo ve los de su zona.

### 4.7 Servicios premium (cotizaciones)

1. Entra un requerimiento: desde la web comercial (`corporateQuotes.submit`) o lo carga un admin por teléfono (`createFromAdmin`).
2. El admin arma la oferta (`saveQuote`).
3. Vista previa del PDF (`quoteMail.previewQuotePdf`).
4. Envío por correo (`deliverQuote`). El PDF vale 7 días.
5. Estados: pendiente, borrador, enviado, en revisión, reenviado. Se filtra por canal (web o manual).

### 4.8 Chat con usuarios y Errores

- **Chat**: hilos de soporte (`support.listThreadsForAdmin`). Abrir un hilo lo marca leído (`markAdminRead`); se responde con `sendFromAdmin`. El contador del menú muestra los no leídos.
- **Errores de app** (`appErrors.listForAdmin`): hasta 200 errores recientes de las apps.

---

## 5. Flujo de un servicio visto desde la web interna

1. El cliente pide en la app: ruta, **hora de inicio** (mínimo ahora + 1 hora) y horas. El precio sale de horas × tarifa por hora según la hora de inicio (día S/40, noche S/50).
2. El servicio queda `pending`. Aparece en el tablero de **Servicios**.
3. Los choferes cercanos (radio del mercado) ofertan, con un tope de recargo sobre la lista. El cliente elige.
4. Pasa a `assigned`; se genera el código de seguridad y el anticipo del 25%.
5. El chofer sale, llega, valida el código, viaja y finaliza. La ficha muestra cada instante.
6. Al finalizar se descuenta la comisión del saldo del chofer y se crea el pago pendiente.
7. Un administrador completo marca el pago cuando corresponde.

Aceptar una oferta **no vuelve a calcular las horas**: usa las horas y la tarifa guardadas al crear el servicio. Antes se inferían del precio ofertado, lo que habría alterado una tarifa nocturna.

---

## 6. Pantallas que existen en el código pero no están en el menú

No se muestran hoy. Si se necesitan hay que conectarlas en `App.tsx`.

| Pantalla | Estado |
| --- | --- |
| `PremiumTripsView` y `PremiumServiceForm` | Alta de viaje premium (`services.createPremiumServiceAsAdmin`) |
| `IncomeView` | Ingresos (`reports.listRevenueForAdmin`) |
| `TeamView` | Equipo; sus formularios se reutilizan en Cuentas de usuario |
| `PromotionsPanel`, `UsersPanel`, `TopUpsTodayPanel` | Paneles sueltos |
| `GoogleSignInButton` | Inicio de sesión con Google, sin uso |

Backend sin pantalla propia: `listAdmins`, `updateAdminDistricts`, `setAdminPassword` y la bitácora `adminLogs` (`record`, `listRecent`).

---

## 7. Operaciones por consola (Convex)

Para casos donde no hay que esperar a un despliegue de la web:

```powershell
# Fijar la tarifa nocturna de Perú (activa, S/50, de 23 a 5)
npx convex run markets:setNightRate '{"countryCode":"PE","nightHourlyRate":50,"nightStartHour":23,"nightEndHour":5,"enabled":true}' --prod
```

Es una función interna (`internalMutation`). La vía normal es la sección Moneda y tipo de cambio.

---

## 8. Limitaciones conocidas

- La tarifa de **día** es fija en S/40 desde la UI. Solo la nocturna es editable.
- Las apps antiguas que no envían hora de inicio ni horas contratadas se cobran con la tarifa de día hasta que se actualicen.
- El formulario premium del administrador (`createPremiumServiceAsAdmin`) no aplica la tarifa nocturna: el admin escribe la tarifa a mano.
- Cambiar la franja o el monto no modifica servicios ya creados.
- Si un cliente cambia las horas de un viaje ya asignado (`updateAssignedHours`), solo cambia `serviceHours`; no recalcula el precio acordado.
