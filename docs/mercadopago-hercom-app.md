# Mercado Pago — datos de comercio Hercom (Checkout Pro PE)

Referencia interna: qué app usamos, dónde está cada cosa en código y qué hacer en el **panel** vs en **Convex/app**.

Documentación oficial preferencia:  
https://www.mercadopago.com.pe/developers/es/docs/checkout-pro-preferences/create-payment-preference

Panel de la aplicación:  
https://www.mercadopago.com.pe/developers/panel/app/8286191174852687

---

## Identificación en Mercado Pago

| Campo | Valor |
|-------|--------|
| **Nombre de la aplicación** | HercomRecarga |
| **Número / ID de aplicación** | `8286191174852687` |
| **Producto integrado** | Checkout Pro |
| **País** | Perú (MPE) |
| **Cuenta titular (panel)** | Ricardos y mas sac |
| **Correo asociado al proyecto** | `hercom.desarrollo@gmail.com` (operación; no usar como comprador test en checkout) |

### Credenciales (solo ubicación, no pegar tokens en git)

| Entorno | Dónde verlas en panel | Dónde viven en Hercom |
|---------|----------------------|------------------------|
| **Prueba** | App → **PRUEBAS → Credenciales de prueba** (widget **Credenciales → Prueba**) | Convex prod: `MERCADOPAGO_ACCESS_TOKEN`, `MERCADOPAGO_CHECKOUT_URL` |
| **Producción** | **PRODUCCIÓN → Credenciales de producción** | Aún no activadas en panel (completar antes de cobros reales) |

Prefijo habitual en **prueba** Checkout Pro: `APP_USR-` (válido según doc MP; no implica producción solo por el prefijo).

### Webhook

| Campo | Valor |
|-------|--------|
| **URL** | `https://lovable-kudu-343.convex.site/mercadopago/webhook` |
| **Tema** | `payment` |
| **Registro panel** | NOTIFICACIONES → Webhooks |

### App mobile / backend

| Campo | Valor |
|-------|--------|
| **Convex (prod, usado por APK)** | `https://lovable-kudu-343.convex.cloud` |
| **Caso de uso** | Recarga billetera chofer (PEN) |
| **Deep link retorno** | `choferes://checkout/wallet` |

---

## Paso panel: «1. Crear una preferencia de pago»

### ¿Se configura en el panel o manualmente?

**No se crea cada preferencia a mano en el panel.**  
El panel solo lleva el **checklist de integración** (“Realizar integración”). El botón **«Ya lo hice»** significa: *ya implementamos en nuestro servidor la creación de preferencias por API*.

Según la [doc oficial](https://www.mercadopago.com.pe/developers/es/docs/checkout-pro-preferences/create-payment-preference):

- La preferencia es **server-side**.
- Hay que crear **una preferencia por cada cobro / flujo** (cada recarga del chofer).
- El `id` de la preferencia sale en la **respuesta del API** al crearla; no se copia desde el panel.

En Hercom **ya está implementado**: al pulsar «Pagar con Mercado Pago» en la app.

### Dónde está en el código

| Pieza | Archivo | Qué hace |
|-------|---------|----------|
| Crear preferencia | `packages/backend/convex/lib/mercadopago.ts` → `mpCreateCheckoutPreference` | `POST https://api.mercadopago.com/checkout/preferences` |
| Orquestación | `packages/backend/convex/walletTopUps.ts` → `beginTopUp` | Valida monto, crea orden `pending`, llama MP, devuelve `checkoutUrl` |
| Guardar `preference_id` | Campo legacy `formToken` en `walletTopUpOrders` | Id de preferencia MP |
| `external_reference` | Campo legacy `lyraOrderId` | Ej. `hercom-{timestamp}-…` |
| Abrir checkout | `apps/mobile/.../DriverWalletTopUpView.tsx` | `WebBrowser.openBrowserAsync(session.checkoutUrl)` |

### Payload que envía Hercom hoy (resumen)

```json
{
  "items": [{
    "title": "Recarga billetera Hercom",
    "quantity": 1,
    "unit_price": "<monto S/>",
    "currency_id": "PEN"
  }],
  "external_reference": "<lyraOrderId>",
  "notification_url": "https://lovable-kudu-343.convex.site/mercadopago/webhook",
  "back_urls": {
    "success": "choferes://checkout/wallet",
    "failure": "choferes://checkout/wallet",
    "pending": "choferes://checkout/wallet"
  },
  "auto_return": "approved",
  "statement_descriptor": "HERCOM RECARGA",
  "payer": { "email": "<si el chofer tiene email>" }
}
```

Respuesta usada: `id` (preferencia) + `init_point` (o `sandbox_init_point` si `MERCADOPAGO_CHECKOUT_URL` lo indica).

### Qué hacer en el panel en este paso

1. Confirmar que **una recarga de prueba** en la app abre checkout MP (banner Test si usás credencial de prueba).
2. Clic en **«Ya lo hice»** en el paso 1 del checklist (captura “Realizar integración”).
3. Seguir paso 2 del checklist: **frontend móvil** (abrir URL = equivalente a “inicializar checkout” sin SDK web).
4. Paso 3 notificaciones: en vuestra captura ya puede aparecer ✓ si el webhook está registrado.

**No hace falta** rellenar formularios en el panel para cada monto S/10, S/20, etc.

### Cómo “probar” que el paso 1 está bien

1. Panel → **PRUEBAS → Credenciales de prueba** alineadas con Convex.
2. App → Dinero → Recargar → **Pagar con Mercado Pago**.
3. Si abre `mercadopago.com.pe` con ítem “Recarga billetera Hercom”, la preferencia se creó bien.
4. Opcional: logs Convex / dashboard MP en actividad de la app.

---

## Etapas del panel (referencia)

| Checklist MP | Estado Hercom |
|--------------|---------------|
| 1. Crear preferencia | **Código listo** → marcar «Ya lo hice» tras probar un pago |
| 2. Configurar frontend web/móvil | **Móvil:** `expo-web-browser` + deep link |
| 3. Notificaciones de pago | **Webhook** en código + URL en panel |
| Probar integración | Ver `docs/mercadopago-dashboard-map.md` |

---

## Enlaces útiles

- Mapa clics panel: `docs/mercadopago-dashboard-map.md`
- Paquete auditoría: `docs/mp-audit-context.txt`
- Compras de prueba: https://www.mercadopago.com.pe/developers/es/docs/checkout-pro-preferences/integration-test/test-purchases