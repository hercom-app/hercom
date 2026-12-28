# Mapa Hercom vs kit Mobility

Comparación lado a lado para alinear forma con el Figma Mobility y conservar marca y flujo Hercom.

Archivo: [HERCOM en Figma](https://www.figma.com/design/HZn7awtFhXyyRgThOa2XHU/HERCOM?node-id=0-1). Página Passenger. Kit de referencia en el mismo archivo.

Vista de trabajo en el repo: `apps/design-html/compare/`. Columna **A** = HTML actual. Columna **B** = captura del kit. Columna **C** = Hercom objetivo.

Decisiones fijas:

- Del archivo **HERCOM Passenger** (sección `inicio de sesión`): flujo auth + onboard validado — ver [flujo-inicio-de-sesion.md](flujo-inicio-de-sesion.md).
- Del kit Mobility genérico: composición, ritmo y jerarquía para pantallas **pendientes de migrar**.
- De Hercom: azul `#0B70FE`, lienzo `#F4F6F9`, Plus Jakarta Sans, copy **remplazo**, campos vacíos al pedir, Lima/Callao, ofertas, anticipo.
- No se copian: AI booking, Rent a car, City to city, login Apple/teléfono del kit, onboard del kit Uber.

El asiento de Figma de esta sesión es View y el MCP alcanzó el tope del plan Starter. El mapa vive aquí y en `compare/` hasta poder clonar frames en una página Comparación.

---

## Cliente

### Flujo Inicio de sesión · Figma sección `inicio de sesión` `1:6574`

Documentación completa: [flujo-inicio-de-sesion.md](flujo-inicio-de-sesion.md). Orden en app: **Splash → Login → Correo/OTP → Onboard 1–3 → Setup → Permisos → Home** (onboard **después** del login).

| Vista | Node | Estado |
| --- | --- | --- |
| Splash | `2167:68` | Congelado |
| Iniciar Sesión | `2160:397` | Congelado (Google + Continuar con Correo) |
| Onboard 1–3 | `1:963`, `2185:2`, `1:1994` | Validado; ilustraciones 3D |
| Correo | `1:6240` | Pantalla lienzo, título 28 |
| OTP | `1:6337` | 6 celdas |
| Setup | `1:6391` | Nombres + apellido |
| Permisos | `1:6472` | Dos tarjetas |
| Ubicación off | `1:6528` | Ajustes + continuar |

**No tocar** Splash ni Iniciar Sesión sin aprobación. El resto del cliente se migra 1×1 fuera de esta sección.

### M-00 Login · Hercom `2160:397` vs kit SignIn `1:6146`

| | |
| --- | --- |
| A | Mapa azul, marca Hercom, tarjeta «Cuidamos de ti y de tu familia», Google + Continuar con Correo (flujo externo a Correo/OTP). |
| B | Título grande, cuatro métodos (Apple, Google, teléfono, email), CTA lima/negro. |
| C | `SignInScreen.tsx` (congelado) + pasos en `screens/auth/` |

- **Tomamos:** título con más peso, CTA alto 56, radio de control 16, pie legal quieto.
- **Adaptamos:** Google + correo en pantallas separadas. Copy de remplazo. Mapa y marca Hercom.
- **No aplica:** Apple, teléfono del kit, onboard del kit, login email embebido en una sola tarjeta (salvo modo legacy interno).

### M-C10 Home · kit Main `1:13863` / Ride Where `4:14564`

| | |
| --- | --- |
| A | Mapa + hoja con recojo, destino y chips Casa / Favorito. |
| B | Saludo, buscador grande, servicios Ride / City / Chauffeur / Rent, upcoming, saved places. |
| C | `apps/design-html/target/m-c10-home.html` |

- **Tomamos:** jerarquía del buscador, filas de lugares guardados, padding 20, hoja con handle.
- **Adaptamos:** el recuadro sigue diciendo «¿Dónde te llevará tu chofer para remplazo?». Casa y favoritos se quedan. Servicios comerciales de hercom.pe, no Ride/City/Rent.
- **No aplica:** AI booking, city-to-city, rent a car. La barra inferior del kit se adapta a Pedir, Servicios, Ayuda y Perfil, con azul Hercom.

### M-C11 Introduce tu ruta · kit Ride Where `4:14564`

- **Tomamos:** cabecera con volver, campos De / A apilados, lista de sugerencias con icon well y chevron.
- **Adaptamos:** avisos de Lima y Callao. Continuar es la única salida. Cierre con `chevron-back`, no una X.
- **No aplica:** «Ask AI instead», Now, city-to-city.

### M-C14 Confirmar · kit Ride Schedule `4:14803` / Review `1:16088`

- **Tomamos:** chips de día, lista de hora, CTA fijo al pie, título de pregunta grande.
- **Adaptamos:** fecha, hora, tiempo y para quién empiezan vacíos. Tarifa espera esos tres datos. CTA «Buscar choferes».
- **No aplica:** hora preseleccionada del kit, clases de auto, precio en euros.

### M-C16 Tus servicios / M-C02 Historial · kit Bookings `4:13229`

- **Tomamos:** título grande, tarjetas blancas, píldora de estado, CTA al pie.
- **Adaptamos:** Tus servicios = activos. Historial = terminados. Estrella de ofertas en la esquina. «Pedir otro servicio» / «Pedir un servicio».
- **No aplica:** pestañas Upcoming/Ongoing del kit, city-to-city, rental, concierge.

### M-C17 Viaje activo · kit Ride Arriving `4:14946` / OnTrip `4:15075` / Tracking `4:14088`

- **Tomamos:** mapa + hoja, título de estado, fila de chofer, acciones circulares (Chat, llamar), cancelar en texto.
- **Adaptamos:** código del viaje Hercom, anticipo 25 %, ofertas, Chat visible sin scroll. Sin PIN de arranque tipo kit si el flujo Hercom usa el código propio.
- **No aplica:** OTP del kit, placa europea, SOS rojo del kit (Hercom usa el centro de seguridad).

### M-C20 Oferta

- **Tomamos:** ficha de chofer con foto, valoración y CTA fijo.
- **Adaptamos:** «Elegir este chofer», datos de cobro, tarifa en soles.
- **No aplica:** clases Comfort / V-Class.

### M-C01 Menú / ayuda · kit Profile `5:22039` / Help `5:22523`

- **Tomamos:** héroe de perfil, secciones con icon well, filas con chevron, ayuda agrupada.
- **Adaptamos:** Ayuda agrupa Preguntas frecuentes, Soporte y Seguridad. Perfil tiene Mi información, legal, cerrar sesión y Síguenos. Sin modo oscuro.
- **No aplica:** Saved travellers, Payment methods del kit, Driving licence.

### M-C31 Mi información

- **Tomamos:** cabecera centrada con `chevron-back`, tarjeta de campos, CTA Guardar.
- **Adaptamos:** nombres, apellido paterno, apellido materno, correo. Sin campo Usuario.
- **No aplica:** idioma, región, AI preferences.

### Valoración M-C28

- **Tomamos:** pie fijo con CTA.
- **Adaptamos:** estrellas Hercom y copy de saldo cuando aplica.
- **No aplica:** tip del kit.

---

## Chofer

El kit es passenger. Se usa el mismo lenguaje, no un frame 1:1.

### M-D01 Servicio

- **Tomamos:** mapa + hoja, handle, cifras grandes, CTA de conexión.
- **Adaptamos:** saldo, radio, deslizar para conectar, tabs Servicio / Lista / Dinero / Chats / Perfil.
- **No aplica:** booking passenger, AI.

### M-D02 Lista

- **Tomamos:** tarjetas de solicitud con ruta, hora y CTA.
- **Adaptamos:** ofertas y abiertos Hercom, radio de búsqueda.

### Tarjeta de viaje en curso

- **Tomamos:** estado, pasajero, ruta, acciones circulares.
- **Adaptamos:** checklist, salir a recoger, navegación, código.

### M-D10 Checklist

- **Tomamos:** pasos en tarjeta, fotos en well, CTA al pie.
- **Adaptamos:** fotos del vehículo y daños Hercom.

### M-D03 Dinero

- **Tomamos:** cifra de saldo, filas de movimiento, CTA recargar.
- **Adaptamos:** Mercado Pago, comisión, soles.

### M-D05 Perfil

- **Tomamos:** héroe + filas con icon well, igual que cuenta cliente.
- **Adaptamos:** datos de cobro, documentos, modo cliente.

### M-D20 Inscripción

- **Tomamos:** formulario en tarjetas, CTA fijo.
- **Adaptamos:** zona Lima/Callao, documentos, Google.

---

## Primitivos que salen de este mapa

1. Header y volver (`chevron-back`)
2. Bottom sheet
3. CTA primario / secundario
4. Tarjeta, fila, icon well
5. Campo de ruta De / A
6. Empty / error

Una incongruencia se cierra en el primitivo, no con un estilo suelto en la pantalla.
