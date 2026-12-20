# Pendientes para producción

Lista de lo que falta antes de publicar en producción o subir a Play Store.

## Play Store

| Pendiente | Detalle |
| --- | --- |
| Video de ubicación en segundo plano | Play pide un video corto, de hasta 30 segundos, que muestre: abrir la app, el aviso «Ubicación durante el viaje», Aceptar y el diálogo del sistema, Ahora no, y el viaje con la ruta mientras el chofer usa Waze. Sin ese video la declaración de `ACCESS_BACKGROUND_LOCATION` no se aprueba. |
| Declaraciones en Play Console | Seguridad de los datos, ubicación en segundo plano, servicio en primer plano de ubicación, ubicación precisa, clasificación de contenido, público, anuncios y usuario de prueba para el revisor. Se completan en la consola, no en el código. Textos para pegar: ver la sección de abajo. |
| Nueva build nativa | Entran el micrófono (`RECORD_AUDIO`) para la llamada por internet, WebRTC y los textos de permiso nuevos. Un EAS Update no cambia el manifiesto. El AAB debe apuntar a Android 16 (API 36) o superior. |
| Llamada por internet | Convex de producción ya tiene `tripCalls` y las tablas `serviceCalls` y `serviceCallSignals`. Sin TURN algunas redes móviles no conectan el audio. Credenciales TURN: `TURN_URL`, `TURN_USERNAME`, `TURN_CREDENTIAL` en Convex. |
| Desplegar Convex | El borrado de cuenta y la llamada por internet ya están en producción. |
| Publicar la web | La página `https://www.hercom.pe/eliminar-cuenta` y el texto nuevo de privacidad tienen que estar en el sitio público antes de pegar esas URL en Play Console. |

## Textos para Play Console

Ubicación precisa (`ACCESS_FINE_LOCATION`): el cliente completa el punto de recojo y el chofer comparte la ruta del viaje en curso. La ubicación aproximada no alcanza para llegar a la puerta ni para mostrar el recorrido real.

Ubicación en segundo plano (`ACCESS_BACKGROUND_LOCATION`): durante un viaje ya iniciado, el chofer abre Waze y la app deja de estar visible. Sin este permiso el cliente pierde la ruta real. El registro empieza al iniciar el viaje y se detiene al terminarlo. No se usa para publicidad.

Servicio en primer plano de ubicación: el mismo viaje muestra la notificación «Viaje en curso» mientras se guarda el recorrido.

Micrófono (`RECORD_AUDIO`): el cliente y el chofer se llaman por internet dentro de la app, solo hasta que el chofer llega al punto de recojo. El audio no se graba ni se guarda. No se usa el marcador del teléfono.

Seguridad de los datos, audio: se procesa en vivo durante la llamada. No se almacena. No se comparte con publicidad. La finalidad es la comunicación entre cliente y chofer. La llamada es opcional: el chat sigue disponible.

URLs para la ficha:
- Privacidad: `https://www.hercom.pe/politica-de-privacidad`
- Eliminar cuenta: `https://www.hercom.pe/eliminar-cuenta`

## App — lado chofer

| Momento | Mensaje | Qué validar |
| --- | --- | --- |
| Inicio de servicio | «Aun no haz llegado al punto de partida» | La ubicación del chofer tiene que coincidir con el punto de inicio. |
| Fin de servicio | «Aun no haz llegado al punto de llegada» | La ubicación del chofer tiene que coincidir con el punto de llegada. |

## Mercado Pago

Poner las credenciales de producción.
