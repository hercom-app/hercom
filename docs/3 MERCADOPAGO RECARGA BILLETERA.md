# Mercado Pago (Checkout Pro) — recarga de billetera del chofer

Resumen para Hercom · Perú (MPE) · app **HercomRecarga** (producto Checkout Pro).

## Qué hace el chofer

1. En la app: **Dinero → Recargar** → monto libre (**S/10 – S/500**).
2. **Pagar con Mercado Pago** → Convex crea una **preferencia** y la app abre el `init_point` con `expo-web-browser`.
3. Paga en Mercado Pago (**Yape**, tarjeta, cuenta MP, etc.).
4. Al volver a la app se **confirma solo**; si MP aún no responde, queda **Confirmar pago** como respaldo. El **webhook** puede acreditar sin esperar al navegador.

El chofer **no** puede acreditarse saldo sin pago real: el servidor no confía en el móvil.

**Saldo billetera** (digital, en Convex): `sum(recargas top_up) − sum(comisiones commission_debit)`. Las recargas son pagos a Hercom vía Mercado Pago; las comisiones se descuentan al cerrar viajes.

## Convex

| Pieza | Dónde | Para qué |
| --- | --- | --- |
| `MERCADOPAGO_ACCESS_TOKEN` | Convex (env) | Crear preferencias y consultar pagos |
| Órdenes y saldo | Convex (BD) | `walletTopUpOrders`, `driverWallets` |
| Checkout del chofer | **Mercado Pago** (Checkout Pro) | Medios de pago Perú |
| Webhook | `https://<deployment>.convex.site/mercadopago/webhook` | Acreditar con tema `payment` |

## Claves en Convex (nunca en git)

| Variable | Contenido |
| --- | --- |
| `MERCADOPAGO_ACCESS_TOKEN` | Access Token de la aplicación (vendedor) |
| `MERCADOPAGO_CHECKOUT_URL` | `init_point` (prod/default) o `sandbox_init_point` (pruebas) |
| `CONVEX_SITE_URL` | URL pública del deployment (webhook y notificaciones) |

## Flujo técnico

```
App (chofer)
  → walletTopUps:beginTopUp { amountPen }
      → POST /checkout/preferences
      → insert walletTopUpOrders (pending)
      → checkoutUrl = init_point
  → WebBrowser: checkout Mercado Pago
  → fulfillTopUp o webhook payment
      → GET /v1/payments/search?external_reference=…
      → si approved: driverWallets + walletTransactions (top_up)
```

Archivos: `lib/mercadopago.ts`, `walletTopUps.ts`, `mercadopagoWebhookHttp.ts`, `DriverWalletTopUpView.tsx`.

## Panel Mercado Pago

- [Tus integraciones](https://www.mercadopago.com.pe/developers/panel/app) → **HercomRecarga**
- Webhooks: URL de producción/sandbox → `{CONVEX_SITE_URL}/mercadopago/webhook`, tema **Pagos**
- Deep link app: `choferes://checkout/wallet` (`back_urls` en la preferencia)

## Referencias

- [Checkout Pro — resumen](https://www.mercadopago.com.pe/developers/es/docs/checkout-pro-preferences/overview)
- [Preferencia de pago](https://www.mercadopago.com.pe/developers/es/docs/checkout-pro-preferences/create-payment-preference)
- [Integración Expo](https://www.mercadopago.com.pe/developers/es/docs/checkout-pro-preferences/mobile-integration/react-native-expo-go)
- [Notificaciones de pago](https://www.mercadopago.com.pe/developers/es/docs/checkout-pro-preferences/payment-notifications)