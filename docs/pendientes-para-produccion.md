# Pendientes para producción

Lista de lo que falta antes de publicar en producción o subir a Play Store.

## Desarrollo y prueba en el teléfono

| Pendiente | Detalle |
| --- | --- |
| App de desarrollo y app de producción | Hoy hay una sola app instalable (`com.proyecto.choferes`) y un solo Convex (`lovable-kudu-343`). Hace falta una app de desarrollo, con su propio identificador y canal, y otra de producción. Así se prueba sin pisar lo que verá el usuario final. |
| Dejar de usar Expo Go como prueba principal | Expo Go por túnel tarda demasiado en abrir y en el login. Mientras no exista la app de desarrollo, las vistas y el login se comparan con un EAS Update completo sobre la app instalada. |
| Probar ahora con producción | La app todavía no está publicada en Play Store. Mientras tanto se puede probar con el canal `production` y Convex de producción. Eso deja de ser aceptable cuando haya usuarios reales. |

## Play Store

| Pendiente | Detalle |
| --- | --- |
| Video de ubicación en segundo plano | Play pide un video corto, de hasta 30 segundos, que muestre: abrir la app, el aviso «Ubicación durante el viaje», Aceptar y el diálogo del sistema, Ahora no, y el viaje con la ruta mientras el chofer usa Waze. Sin ese video la declaración de `ACCESS_BACKGROUND_LOCATION` no se aprueba. |
| Declaraciones en Play Console | Seguridad de los datos, ubicación en segundo plano, servicio en primer plano de ubicación, ubicación precisa, clasificación de contenido, público, anuncios y usuario de prueba para el revisor. Se completan en la consola, no en el código. Textos para pegar: ver la sección de abajo. |
| Cuentas de prueba para el revisor | Play necesita un cliente y un chofer que puedan iniciar sesión en producción. Esas cuentas se crean en la app; no van en el código. |
| Prueba interna y AAB | Primero una APK interna para probar en el teléfono. Después el AAB de producción, con micrófono, WebRTC y Android 16 (API 36). Un EAS Update no cambia el manifiesto. |
| Llamada por internet | Convex de producción ya tiene `tripCalls`, las tablas `serviceCalls` y `serviceCallSignals`, y TURN de Metered (`TURN_URL`, `TURN_USERNAME`, `TURN_CREDENTIAL`). La llamada se prueba en la APK interna, porque WebRTC va en el binario. |

La web pública ya tiene `https://www.hercom.pe/eliminar-cuenta` y la privacidad del 19 de diciembre de 2026. Convex de producción ya tiene la llamada y el borrado que quita nombre, teléfono, foto pública y enlace de ruta. Falta publicar otra vez la privacidad, los términos y la página de eliminar cuenta, y llevar a la app el login solo con Google y el cierre de billetera desde soporte.

## Textos para Play Console

Ubicación precisa (`ACCESS_FINE_LOCATION`): el cliente completa el punto de recojo y el chofer comparte la ruta del viaje en curso. La ubicación aproximada no alcanza para llegar a la puerta ni para mostrar el recorrido real. El botón de ubicación de un solo uso no alcanza: el recojo y la ruta se actualizan mientras dura el servicio.

Ubicación en segundo plano (`ACCESS_BACKGROUND_LOCATION`): durante un viaje ya iniciado, el chofer abre Waze y la app deja de estar visible. Sin este permiso el cliente pierde la ruta real. El registro empieza al iniciar el viaje y se detiene al terminarlo. No se usa para publicidad.

Servicio en primer plano de ubicación: el mismo viaje muestra la notificación «Viaje en curso» mientras se guarda el recorrido. Si el sistema retrasa o corta esa tarea, el cliente deja de ver la ruta en vivo.

Micrófono (`RECORD_AUDIO`): el cliente y el chofer se llaman por internet dentro de la app, desde que el viaje queda asignado hasta que inicia el viaje. El audio no se graba ni se guarda. No se usa el marcador del teléfono.

Seguridad de los datos:
- Ubicación precisa: recojo del cliente y ruta del viaje. No se usa para publicidad.
- Información personal: nombre, correo, teléfono, DNI, direcciones y lugares guardados.
- Fotos: selfie, brevete, documentos del chofer y checklist del vehículo.
- Audio: se procesa en vivo durante la llamada. No se almacena.
- Mensajes: chat del viaje y chat de soporte.
- Información financiera: Yape, Plin o cuenta del chofer, saldo de comisión y recargas con Mercado Pago.
- Identificadores: token de notificaciones e identificador del dispositivo para diagnosticar fallos.
- Diagnóstico: reportes de cierre y error, incluidos Sentry. No se usan para publicidad.
- Los datos van cifrados en tránsito. La cuenta se puede eliminar en la app y en `https://www.hercom.pe/eliminar-cuenta`.

Descripción corta para la ficha, ubicación: durante un viaje ya iniciado, Hercom guarda la ruta del chofer aunque use Waze, para que el cliente vea el recorrido real.

URLs para la ficha:
- Privacidad: `https://www.hercom.pe/politica-de-privacidad`
- Eliminar cuenta: `https://www.hercom.pe/eliminar-cuenta`

## App — omitido en esta prueba

El cliente puede pedir un viaje sin DNI, nombres ni selfie. `requireClientIdentity` existe y no se usa. Queda documentado; no se exige ahora.

## App — lado chofer

| Momento | Mensaje | Qué validar |
| --- | --- | --- |
| Inicio de servicio | «Aun no haz llegado al punto de partida» | La ubicación del chofer tiene que coincidir con el punto de inicio. Omitido mientras dura esta prueba. |
| Fin de servicio | «Aun no haz llegado al punto de llegada» | La ubicación del chofer tiene que coincidir con el punto de llegada. Omitido mientras dura esta prueba. |

## Mercado Pago

Poner las credenciales de producción.
