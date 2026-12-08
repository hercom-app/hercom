# Capacitación — Recarga chofer con Mercado Pago (Hercom)

**Producto Hercom:** Checkout Pro (redirección a `mercadopago.com.pe`).  
**App MP:** HercomRecarga · ID `8286191174852687`.

Docs oficiales:

- [Compras de prueba Checkout Pro](https://www.mercadopago.com.pe/developers/es/docs/checkout-pro-preferences/integration-test/test-purchases)
- [Cuenta comprador de prueba](https://www.mercadopago.com.pe/developers/es/docs/checkout-pro-preferences/integration-test/introduction)
- [Cuentas de prueba (panel)](https://www.mercadopago.com.pe/developers/es/docs/your-integrations/test/accounts)

---

## Importante: Yape en Checkout Pro ≠ “teléfono de prueba Yape”

| Integración | ¿Teléfono/OTP de prueba para Yape? | Dónde está en la doc |
|-------------|-----------------------------------|----------------------|
| **Checkout Pro** (lo que usa Hercom) | **No** documenta celular ni OTP de prueba para Yape. | [Test purchases – medio offline](https://www.mercadopago.com.pe/developers/es/docs/checkout-pro-preferences/integration-test/test-purchases) |
| **Checkout API** (otro producto) | Sí: celulares `111111111`… + OTP `123456` | [Yape Checkout API](https://www.mercadopago.com.pe/developers/es/docs/checkout-api-payments/integration-configuration/yape) |

**No confundir al equipo:** los números `111111111` / OTP `123456` **no aplican** al flujo actual de la app (Checkout Pro). Si alguien los busca, es para otra integración.

En **Checkout Pro + prueba + Yape/offline**, Mercado Pago define éxito así:

- Llegas a la pantalla que explica cómo completar el pago (código Paycash, Yape, etc.).
- El pago queda **`pending`** (pendiente), no `approved` al instante.
- En Hercom verás **«Pago en proceso»**; el saldo sube cuando MP marque **approved** (webhook o «Confirmar pago» más tarde).

En **producción real**, el chofer paga con su **Yape real** en el flujo de Mercado Pago (no hay “Yape de prueba” documentado para Checkout Pro).

---

## Qué necesitás del panel (antes de capacitar)

1. [Tus integraciones](https://www.mercadopago.com.pe/developers/panel/app) → **HercomRecarga**.
2. Arriba: modo **Prueba**.
3. Menú **PRUEBAS → Cuentas de prueba** → selector **Comprador**.
4. Copiar y guardar en un lugar interno seguro (no WhatsApp público):
   - **Usuario** y **Contraseña** del comprador test
   - **User ID**
   - **Código de verificación** (6 dígitos) si pide email al login

Si falta comprador: **Crear cuenta de prueba** → país **Perú** → tipo **Comprador** → saldo ficticio.

**Credenciales de prueba** (vendedor/backend): **PRUEBAS → Credenciales de prueba** — las administra desarrollo en Convex, no el chofer.

---

## Flujo que debe aprender el chofer (app Hercom)

1. Iniciar sesión en **Hercom** como chofer.
2. **Dinero** → **Recargar saldo** → monto (S/ 10 – S/ 500) → **Pagar con Mercado Pago**.
3. Se abre el navegador de Mercado Pago (banner **Test** en capacitación).
4. **Iniciar sesión en Mercado Pago** con la **cuenta comprador de prueba** (usuario/contraseña del panel), no con el Gmail del negocio ni con Yape personal fuera de ese login.
5. Elegir medio de pago y pagar.
6. Volver a Hercom (cerrar navegador o «Volver a la tienda»).
7. Si acreditó: **«Recarga acreditada»**. Si no: **«Pago en proceso»** o **«Confirmar pago»**.

El login de Mercado Pago ocurre **dentro del checkout**, no en la pantalla de login de Hercom.

---

## Dos guiones de capacitación

### A) Prueba rápida — saldo que sube al instante (tarjeta / dinero test)

**Objetivo:** demostrar que la recarga funciona end-to-end.

1. Checkout Test + **comprador de prueba**.
2. Elegir **Dinero disponible** (recomendado) **o** tarjeta de prueba:
   - Visa `4009 1753 3280 6176`, CVV `123`, venc. `11/30`
   - Titular: **`APRO`**, DNI `123456789`
3. **Pagar** → volver a Hercom → debe salir **Recarga acreditada**.

Doc: [Tarjetas de prueba](https://www.mercadopago.com.pe/developers/es/docs/your-integrations/test/cards)

### B) Prueba Yape / transferencia (flujo real offline)

**Objetivo:** mostrar que el chofer puede elegir Yape/BCP; explicar que el saldo **no** es inmediato en prueba.

1. Checkout Test + **comprador de prueba**.
2. **Elegir otro medio de pago** → **Yape** (o BCP / Paycash).
3. Completar hasta la pantalla de instrucciones (código, etc.).
4. En Hercom: **«Pago en proceso»** = **correcto** según doc MP.
5. Decir al grupo: *«En prueba, Mercado Pago deja el pago pendiente. En producción, cuando el chofer paga con Yape real, MP confirma y ahí sumamos el saldo.»*

**No prometer** en capacitación que Yape test deje el saldo en S/ al momento.

---

## Errores comunes al enseñar

| Error | Qué pasa | Qué decir |
|-------|----------|-----------|
| Login con cuenta real (Ricardos y mas sac) en checkout Test | Mezcla de entornos | Usar solo **comprador de prueba** |
| Buscar “teléfono Yape 111111111” en la app Hercom | Es doc de **Checkout API**, no Pro | En Pro: login comprador test + elegir Yape en checkout |
| Esperar saldo inmediato tras Yape test | MP deja `pending` | Usar guión A para demo de saldo; guión B para Yape |
| No cerrar el navegador | Tarda en sincronizar | Cerrar MP y pulsar **Confirmar pago** si hace falta |

---

## Producción (cuando salgan de Test)

- Panel: **Producción** + credenciales productivas en Convex (desarrollo).
- Chofer: **su cuenta Mercado Pago / Yape real** en el checkout (sin comprador test).
- Yape/BCP pueden tardar en confirmar; la app puede mostrar **Pago en proceso** hasta **approved**.

---

## Checklist facilitador (5 min antes de la sesión)

- [ ] Comprador test copiado desde **Cuentas de prueba → Comprador**
- [ ] App Hercom actualizada (canal **production** + OTA reciente)
- [ ] Monto de demo S/ 10
- [ ] Guion A listo para “wow” de saldo
- [ ] Guion B listo para Yape sin frustración (pendiente = OK)

---

## Pregunta frecuente para el gerente

**«¿Por qué no hay celular de prueba Yape como en los tutoriales de API?»**  
Porque Hercom usa **Checkout Pro**: Mercado Pago hospeda el pago y en prueba solo documenta **cuenta comprador test + medio offline → pendiente**. Los celulares/OTP de prueba son del producto **Checkout API**, otra integración.

Si en el futuro se quisiera Yape embebido con teléfono/OTP de prueba, sería **cambio de producto** (Checkout API/Bricks), no un ajuste del panel actual.