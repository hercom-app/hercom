# Mobility design system

**Fuente de verdad:** `MOBILITY` y `HERCOM_COLORS` en `apps/mobile/src/constants/theme.ts`, y este documento. Mandan sobre cualquier referencia externa heredada.

**Alcance:** toda la app mobile. Lienzo, superficies, bordes, texto, tarjetas, radios y navegación salen de aquí. El único acento interactivo del tema claro es el azul institucional `#0B70FE`.

## Jerarquía de superficies

Tres niveles. No se introducen otros grises de fondo.

| Nivel | Token | Hex | Uso |
| --- | --- | --- | --- |
| Lienzo | `HERCOM_COLORS.canvas`, `MOBILITY.canvas`, `MOBILITY.well`, `HERCOM_COLORS.surfaceMuted` | `#F4F6F9` | Pantallas con tarjetas y menú lateral. Pozo de ícono sobre tarjeta blanca. |
| Superficie elevada | `HERCOM_COLORS.surface`, `MOBILITY.surface` | `#FFFFFF` | Tarjetas, modales y bottom sheets. |
| Tinte de marca | `HERCOM_COLORS.primarySoft`, `BLUE_ROLES.actionSoft` | `#EEF4FE` | Badges, códigos, avatares y estados activos. |

## Preferencia visual vigente de producto

1. **Tema claro como experiencia por defecto:** lienzo `#F4F6F9`; tarjetas y hojas en blanco.
2. **Tarjetas compactas y semánticas:** radio de tarjeta `MOBILITY.radius.card` (20), borde `#E6E6E1`, divisores internos. Control 16, pozo de ícono 12. Evitar listas sueltas sobre el lienzo.
3. **Jerarquía sobria:** títulos centrados cuando son pantallas secundarias; texto `#0B0B0C`; secundarios `#5E6066`.
4. **Azul institucional como único acento:** switches activos, cámara, CTA y links de acción. No usar verde neón/lima.
5. **Contenido comercial auténtico:** reutilizar las fotografías y encuadres de `hercom.pe`; `resizeMode="cover"` y escala proporcional, sin reinterpretar la imagen.
6. **Acciones con verbos directos:** «Navegación», «Guardar cambios», «Pedir un servicio». No mostrar nombres de proveedores externos como CTA cuando la intención del usuario es la acción.
7. **Menú lateral como centro de navegación:** perfil arriba; servicios agrupados; Preguntas frecuentes, Soporte y Seguridad agrupados; cerrar sesión; **Síguenos siempre al final**. Sin interruptor de modo oscuro.
8. **Mi información directa:** no hay pantalla Configuración intermedia. La tarjeta de perfil abre nombres, apellido paterno, apellido materno y correo; no hay campo «Usuario».

---

## 1. Principios

1. **Lienzo helado, tarjeta blanca:** fondo `#F4F6F9` detrás de tarjetas; profundidad por **borde** `#E6E6E1` + blanco, no por un segundo gris.
2. **Una tarjeta = un grupo semántico** con radio **20 px**, padding **14–16 px**, divisores **1 px** `#E6E6E1` entre filas.
3. **Jerarquía en tres niveles de texto:** título de pantalla (28 px extrabold), etiqueta de sección (13 px bold muted), fila (título 14.5 px bold + subtítulo 12.5 px regular).
4. **Iconografía en “well”:** cuadrado **40×40**, radio **12**, fondo `#F4F6F9`. Badges y estados activos usan el tinte `#EEF4FE`; la acción usa azul Hercom.
5. **Acento mobility:** azul `#0B70FE`. No usar verde lima.
6. **Navegación lateral agrupada:** tarjetas blancas, divisores y una jerarquía clara de cuenta → servicios → soporte/seguridad.
7. **Estados:** badge verificado fondo `#E7F6EC`, texto `#15803D`; destructivo (sign out) `#C2272D` sobre botón outline blanco.
8. **Nada elegido por defecto en el pedido.** Hercom es chofer de remplazo: el cliente suele estar desorientado. Hora, tiempo y para quién empiezan vacíos. Si un campo ya viene marcado, no hay forma de saber que lo eligió.

Evitar pantallas “planas”: si solo hay texto en filas sin icon well, título de sección o borde de tarjeta, **no** cumple este sistema.

---

## 2. Tokens Mobility

En código: `MOBILITY` en `apps/mobile/src/constants/theme.ts`.

| Token | Hex / valor | Uso |
| --- | --- | --- |
| `canvas` | `#F4F6F9` | Lienzo de pantallas con tarjetas y menú |
| `ink` | `#0B0B0C` | Títulos, valores primarios |
| `muted` | `#5E6066` | Subtítulos, sección, helper |
| `border` | `#E6E6E1` | Borde de tarjeta y hairlines. El riel de ruta usa `HERCOM_COLORS.borderStrong` (`#CBD5E1`), no este borde |
| `well` | `#F4F6F9` | Fondo del icono; mismo lienzo, no un gris aparte |
| `surface` | `#FFFFFF` | Tarjetas, modales y bottom sheets |
| `accent` | `#0B70FE` | Switch activo, cámara, CTA, estado seleccionado |
| `accentInk` | `#FFFFFF` | Texto/icono sobre azul |
| `successSoft` | `#E7F6EC` | Chip verificado |
| `success` | `#15803D` | Texto chip |
| `danger` | `#C2272D` | Sign out |
| `radius.card` | `20` | Tarjetas |
| `radius.well` | `12` | Icon tile |
| `radius.control` | `16` | Botones secundarios |
| `radius.avatar` | `30` | Avatar 60 px |
| `space.screen` | `20` | Margen horizontal |
| `space.section` | `20` | Entre bloques |
| `space.row` | `12` | Padding vertical fila |

### Tipografía

En la app: **Poppins** (`POPPINS` en `theme.ts`).

| Peso | RN |
| --- | --- |
| ExtraBold 28 / 18 | `POPPINS.bold` + tamaño objetivo |
| Bold 14.5 / 13 | `POPPINS.semibold` |
| Regular 12.5 / 15 | `POPPINS.regular` |

Para paridad visual con nombres largos: permitir **2–4 líneas** en nombre y apellidos; no truncar a una línea.

---

## 3. Dónde aplica cada token

| Token | Uso | Regla |
| --- | --- | --- |
| `MOBILITY.accent` / `HERCOM_COLORS.primary` | Acento | Siempre azul institucional |
| `HERCOM_COLORS.primary` `#0B70FE` | CTA primario | Guardar, continuar, pedir servicio, ir |
| `MOBILITY.canvas` / `HERCOM_COLORS.canvas` | Lienzo | Pantallas con tarjetas, cuenta y menú. Un solo valor: `#F4F6F9` |
| `HERCOM_COLORS.mapFallback` | Mapa | Relleno del mapa mientras carga. No es un segundo lienzo de interfaz |
| `MOBILITY` vía `ClientAccountUi.tsx` | Cuenta chofer | Perfil, mis datos, cobro — misma piel que pasajero |

Una sola paleta. No introducir canvases, radios ni jerarquías paralelos.

---

## 4. Patrones de componente (implementación RN)

### 4.1 Héroe perfil

- Tarjeta blanca, borde `MOBILITY.border`, radio 20.
- Fila: avatar/foto, columna nombre + correo y chevron. La tarjeta completa abre Mi información.
- Sin chip “completa identidad” salvo estado **verificado** explícito (chip verde).

### 4.2 Sección + lista

- Label sección: 13 bold, `MOBILITY.muted`, padding horizontal 4, top 20.
- Tarjeta lista: filas con gap 12, icon well 40, chevron 18, divisor interno.

### 4.3 CTA

El primario no es un bloque estático. Sigue siendo una sola pieza azul, con respuesta al toque.

- Altura ≥ 52, fondo `HERCOM_COLORS.primary` `#0B70FE`, texto `HERCOM_COLORS.white`.
- El texto puede ir con un ícono de la misma acción, en blanco y a la izquierda: `+` en «Pedir otro servicio», flecha en «Navegación» o continuar. El ícono no cambia de color ni compite con la etiqueta.
- Al presionar: `activeOpacity` cerca de `0.85` y, en `pressIn`, una compresión leve (escala `0.98`) o el tono `HERCOM_COLORS.primaryDark` `#0959CC`. Una sola de las dos respuestas de tono; no las dos a la vez si el resultado se ve oscuro y encogido.
- Sombra suave, la de `ELEVATION.card`: el botón se separa del lienzo sin parecer un bloque pesado. Sin sombra negra fuerte ni un segundo color de marca.
- Primario: fondo `#0B70FE` y letra blanca. Nunca letra negra sobre el azul institucional.
- Secundario: fondo blanco, borde `#0B70FE` y letra `#0B70FE`. Sin sombra del CTA azul.
- Cerrar sesión y cancelar siguen en rojo `#C2272D` sobre outline blanco.

### 4.4 Vista → código (Hercom hoy)

| Vista | Archivo | Notas |
| --- | --- | --- |
| Menú lateral | `SideDrawer.tsx` | Tarjetas claras |
| M-C04b Preguntas frecuentes | `ClientFaqScreen.tsx` | Lista acordeón; el servicio sin pasajero abre la web premium |
| M-C06 Mi información | `ClientSettingsScreen.tsx` | Nombres, dos apellidos, correo |
| Chofer · Perfil / datos | `DriverProfileTab.tsx`, `DriverMyData.tsx` | Héroe compacto (foto derecha, lápiz → edición); filas con ícono vista previa |
| Chofer · Aviso cobro | `DriverOrdersUnavailableBar.tsx` | Mapa + perfil: «Pedidos no disponibles: complete datos» |
| Atención médica | `HelpFab.tsx` | Modal claro, centros en tarjetas y acción «Ir» |

### 4.5 Tus servicios

Pantalla de lista cuando el cliente tiene más de un servicio activo (`ClientDashboard.tsx`). El título es **Tus servicios**.

- Lienzo `HERCOM_COLORS.canvas`. Cada viaje es tarjeta blanca, radio `MOBILITY.radius.card`, borde `HERCOM_COLORS.border`.
- El estado va en píldora: fondo `HERCOM_COLORS.primarySoft`, texto `HERCOM_COLORS.primary`.
- Si el servicio pendiente ya tiene ofertas, una estrella azul con el número va en la esquina superior derecha de la tarjeta. El detalle del viaje no muestra ese conteo.
- La ruta usa `ClientRoutePoint` (sección 4.7). Recojo: `HERCOM_COLORS.success`. Destino: `HERCOM_COLORS.primary`. Sin hex sueltos.
- «Pedir otro servicio» queda fijo al pie, fuera del scroll, con `paddingBottom` del área segura (`insets.bottom + 12`). Sigue el CTA de la sección 4.3, con ícono `+`. La lista scrollea encima y el último viaje se lee entero.

### 4.6 Hoja del viaje en curso

Bottom sheet blanco (`surface`) sobre el mapa. Ejemplos: «Llegó el servicio», «En camino al recojo», «Viaje en curso». Archivos: `ClientActiveTripSheet` y el contenido de `ClientServiceCard` cuando va embebido.

Lo crítico cabe en el primer vistazo. No se esconde detrás de un scroll largo.

Las ofertas del servicio pendiente van en tarjetas: foto, nombre, distancia al recojo, valoración y tarifa. El texto indica que hay que revisar los datos del chofer para elegirlo. Esa revisión abre una pantalla clara (lienzo, tarjetas, CTA azul «Elegir este chofer»), no el modal táctico.

1. Título de estado (la frase del momento).
2. Código del viaje, si existe, en tinte `#EEF4FE`.
3. Chofer (nombre y foto), compacto.
4. Ruta con `ClientRoutePoint`.
5. **Chat** como acceso rápido en esa misma franja, no al final de ofertas, horarios o notas.
6. El anticipo es una línea de tiempo, con el mismo riel que la ruta: paga el 25% y el cálculo, Datos del chofer (Yape, Plin y cuenta), medio digital y Confirma. Sin caja de borde azul ni pasos numerados. Cancelar viaje va debajo.

Espaciado vertical corto entre esos bloques (8–12 px). El scroll, si hace falta, empieza después de Chat. Chat no es un ícono perdido entre acciones secundarias: es la comunicación del viaje y se ve sin rebuscar.

### 4.7 `ClientRoutePoint`

Recojo y destino comparten el mismo eje. El marcador, el conector y el texto no se corren de una fila a la otra.

- Riel de ancho fijo, igual en todas las filas. El punto va centrado en ese riel.
- Recojo: punto `HERCOM_COLORS.success`. Destino: punto `HERCOM_COLORS.primary`. Sin hex sueltos.
- El conector sale del centro del riel y usa `HERCOM_COLORS.border`. No es un borde de tarjeta.
- La etiqueta y la dirección viven en la columna de texto, con el mismo borde izquierdo en cada fila. El punto se alinea con la primera línea de la etiqueta, no con el centro de toda la dirección.
- Un `marginTop` distinto por fila, o un ancho de riel que cambia si hay badge «CAMBIADO», desplaza el eje y no cumple esta regla.

### 4.8 Volver

Toda vista que se abre desde otra —subchat, chat del viaje, datos, recarga, checklist, mapa— vuelve con la misma flecha.

- La flecha es `chevron-back` de Ionicons, 26 px, color tinta `#0B0B0C`. Área de toque 44×44, a la izquierda. El título va centrado cuando la cabecera es de pantalla.
- El atrás nativo del teléfono hace exactamente lo mismo que esa flecha: cierra el chat, sale del subchat a Mensajes, o regresa a la vista anterior. No salta a otra pestaña mientras quede un paso abierto.
- No se usa un texto («Mensajes», «Cerrar») ni un carácter (`←`, `‹`) como control de regreso.

---

## 5. Checklist antes de merge UI pasajero

- [ ] ¿Canvas `MOBILITY.canvas` y bordes `MOBILITY.border`?
- [ ] ¿Filas con icon well de 40 px donde hay ícono de navegación?
- [ ] ¿La pantalla usa `MOBILITY` / `HERCOM_COLORS`, sin paleta paralela?
- [ ] ¿CTA de acción con `HERCOM_COLORS.primary`, ícono blanco si lleva acción, presión visible y sombra suave?
- [ ] En la hoja del viaje, ¿código, chofer, ruta y Chat se ven sin scroll?
- [ ] ¿`ClientRoutePoint` mantiene el mismo eje en recojo y destino?
- [ ] ¿Volver usa la misma flecha `chevron-back` y el atrás nativo del teléfono hace lo mismo?
- [ ] En confirmar viaje, ¿fecha, hora, tiempo y para quién empiezan sin selección, y Buscar choferes sigue apagado hasta los cuatro?

---

## 6. Pedir un servicio

El pedido tiene tres pasos. El cliente no salta de uno a otro solo.

1. **Dashboard.** El recuadro dice «¿Dónde te llevará tu chofer para remplazo?». Al tocarlo abre el paso 2.
2. **Introduce tu ruta.** Modal blanco que sube desde abajo, sobre el mapa. Solo **De** y **A**, para que las sugerencias quepan. La dirección visible no trae el código de provincia. **Continuar** es la única forma de seguir. Al pulsarlo no se muestra el dashboard de por medio. **De** y **A** usan los mismos avisos. Si busca por texto, no se recomiendan lugares fuera de Lima y el Callao, y el aviso dice «No hay sugerencia en la provincia de Lima.» Si elige una sugerencia y no se puede confirmar la zona, el aviso escrito es el mismo. La provincia queda como la nombró Google: Cañete sigue siendo Cañete. Si elige en el mapa un punto fuera, se muestra «Hercom todavía no opera Fuera de las provincias de Lima y el Callao.» Casa, favorito y destino reciente se confirman por coordenadas: si el punto está fuera, usan ese mismo aviso; si está dentro, el pedido guarda departamento y provincia. **Continuar** pide origen y destino con dirección, coordenadas, departamento y provincia. Un borrador viejo confirma la zona por coordenadas antes de seguir.
3. **Confirmar viaje.** Recojo, destino, hora, tiempo, para quién y **Buscar choferes**.

### Hora, tiempo y para quién

Ninguno viene marcado.

- **Fecha.** «Sin elegir» hasta que el cliente marca Hoy, Mañana o un día de los tres siguientes. Cambiar la fecha borra la hora.
- **Hora.** También «Sin elegir». No se abre hasta que hay fecha. En el día de hoy la primera opción es dentro de una hora y el resto va de 5 en 5 minutos.
- **Tiempo.** Los chips de horas empiezan todos sin selección. Hay que elegir uno.
- **Para quién.** Ni «Para mí» ni «Otra persona» vienen activos. Nombre y teléfono solo aparecen después de elegir «Otra persona».

**Buscar choferes** permanece apagado hasta que fecha, hora, tiempo y para quién estén elegidos. Si elige «Otra persona», también pide nombre y teléfono. No se puede pulsar antes.

### Tarifa

La tarifa nocturna se escribe `Tarifa nocturna; S/.{importe} x h`. No hay subtítulo de tarifa bajo «¿Cuánto tiempo necesitas?». La tarifa estimada espera a que haya fecha, hora y tiempo; mientras tanto dice «Elige la fecha, la hora y el tiempo».

### Ruta

Recojo y destino en confirmar viaje usan `ClientRoutePoint`: recojo `HERCOM_COLORS.success`, destino `HERCOM_COLORS.primary`.

Con el viaje asignado y antes del anticipo, el cliente puede pulsar **Editar ruta**. Partida y destino se eligen por texto o en el mapa, con los mismos avisos de **Introduce tu ruta**. Al pulsar **Confirmo anticipo** sale **Revisa el punto de partida**, con el aviso «Hercom no se responsabiliza por ingresar mal el dato de punto de partida.»

### Historial de servicios

En el menú y en la pantalla el nombre es **Historial de servicios**. Solo entran viajes terminados. Las solicitudes activas están en Tus servicios, y ahí se puede cancelar la solicitud. Vacío: ilustración sobre el lienzo, título «Aún no tienes servicios en tu historial», subtítulo «Cuando completes un viaje, quedará registrado aquí.» y CTA «Pedir un servicio».

---

## 7. Mantenimiento

Al cambiar tokens, actualizar la tabla de la sección 2 y `MOBILITY` en `theme.ts`.