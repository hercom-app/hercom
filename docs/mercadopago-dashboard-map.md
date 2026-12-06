# Mapa del panel Mercado Pago ↔ documentación (Hercom / Checkout Pro PE)

Referencia para orientar clics en el **Developer Panel** y contrastar con la doc oficial.  
App: **HercomRecarga** · ID `8286191174852687` · Producto **Checkout Pro**.

Doc base compras de prueba:  
https://www.mercadopago.com.pe/developers/es/docs/checkout-pro-preferences/integration-test/test-purchases

---

## 1. Dos “Mercado Pagos” distintos (no confundir)

| Vista | URL / señal | Para qué sirve | ¿Sirve para integrar? |
|-------|-------------|----------------|------------------------|
| **Developer Panel** | `mercadopago.com.pe/developers/panel/...` · título “Datos de integración” · sidebar “PRUEBAS / NOTIFICACIONES” | Credenciales, cuentas de prueba, webhooks | **Sí** |
| **Cuenta MP (perfil)** | `mercadopago.com.pe/home` · “Perfil” · “Ricardos y mas sac” · tarjetas/direcciones | Billetera personal/negocio | **No** para credenciales ni test buyer |
| **Gestión de integraciones** | `developers/panel/app` · tabla “HercomRecarga” | Lista de apps; entrada a cada app | **Sí** (paso 0) |

Si el usuario está en **Perfil / Tu dinero / Actividad**, hay que ir a **Developers → Tus integraciones**.

---

## 2. Ruta de navegación (clics)

```
mercadopago.com.pe/developers/panel/app
  └─ Fila "HercomRecarga" (8286191174852687) → clic flecha >
       └─ "Datos de integración" (pantalla principal de la app)
            ├─ Menú izquierdo
            │    ├─ Información general
            │    ├─ PRUEBAS
            │    │    ├─ Credenciales de prueba      ← token backend Convex (Prueba)
            │    │    ├─ Cuentas de prueba           ← usuario/contraseña comprador test
            │    │    └─ Tarjetas de prueba          ← números + APRO / CONT / …
            │    ├─ NOTIFICACIONES
            │    │    ├─ Webhooks                      ← URL convex.site + historial
            │    │    └─ IPN                           ← legacy; preferir Webhooks
            │    └─ PRODUCCIÓN
            │         └─ Credenciales de producción  ← solo cuando activen prod
            ├─ Widget derecho "Credenciales"
            │    ├─ pestaña Prueba / Productivas
            │    └─ "Ver datos de la credencial >"
            └─ "Etapas de integración: Checkout Pro" (progreso %)
```

**Atajo global** (doc): esquina superior → **Tus integraciones** → tarjeta de la app.

---

## 3. Doc “Realizar compras de prueba” → dónde clicar en el panel

### A. Antes de pagar (ambiente)

| Paso doc | Qué pide la doc | Dónde en el panel | Qué copiar / configurar |
|----------|-----------------|-------------------|-------------------------|
| Cuenta comprador test | Login en checkout como **comprador de prueba** | App → **PRUEBAS → Cuentas de prueba** → selector **Comprador** | Usuario, contraseña, User ID, código 6 dígitos |
| Credencial vendedor (backend) | Crear preferencia con token de **Prueba** | **PRUEBAS → Credenciales de prueba** o widget **Credenciales → Prueba** | Access Token → variable `MERCADOPAGO_ACCESS_TOKEN` en Convex |
| Evitar mezcla de sesiones | Incógnito | (fuera del panel) | No usar `hercom.desarrollo@gmail.com` en el checkout si es cuenta real |
| Notificaciones | Verificar webhooks tras pago | **NOTIFICACIONES → Webhooks** | URL: `https://lovable-kudu-343.convex.site/mercadopago/webhook` · tema `payment` |

### B. “Inicializar checkout desde preferencia” (Hercom)

La doc enlaza “Agregar SDK al frontend”. En **Hercom mobile** eso es equivalente a:

- Backend crea preferencia (`beginTopUp` en Convex).
- App abre `checkoutUrl` con `expo-web-browser`.

**En el panel:** no hay que instalar SDK en la app para la demo; en “Configurar ambiente de desarrollo” se puede marcar **Ya lo hice** si el flujo por preferencia + URL ya funciona.

### C. Probar **tarjeta** (éxito = `approved`)

| Paso doc | Acción en Hercom / panel |
|----------|---------------------------|
| 1. Login comprador test | Copiar usuario de **Cuentas de prueba → Comprador**; iniciar sesión **dentro** del checkout MP (no en la app Hercom) |
| 2–3. Abrir checkout incógnito | App Hercom → Recargar → Pagar con Mercado Pago |
| 4. Datos tarjeta | **PRUEBAS → Tarjetas de prueba** o doc: Visa `4009…6176`, CVV `123`, venc. `11/30`, titular **`APRO`**, DNI `123456789` |
| Alternativa rápida | En checkout Test: **Dinero disponible** → Pagar |
| Ver resultado | App: “Recarga acreditada” · Panel: **Webhooks** historial (opcional) |

### D. Probar **Yape / offline** (éxito doc = `pending`)

| Paso doc | Acción |
|----------|--------|
| 1. Mismo comprador test | **Cuentas de prueba → Comprador** |
| 4. Medio offline | Checkout → Yape o BCP/Paycash → pantalla de instrucciones/código |
| Éxito esperado | **Pendiente** en MP, no error · App: “Pago en proceso” (Hercom) |
| No esperar | Saldo instantáneo en prueba con Yape (doc: offline no termina en approved al momento) |

Código verificación email (offline): doc dice **últimos 6 dígitos del User ID** del comprador en **Cuentas de prueba**.

---

## 4. Widget “Credenciales” (captura típica)

- **Prueba** (activa): Public Key `APP_USR-…` · Access Token (oculto).
- **Productivas**: vacío hasta activar producción en la app.

Checkout Pro en Perú puede usar prefijo **`APP_USR-` en prueba** (no confundir con producción solo por el prefijo).

Convex (deployment `lovable-kudu-343`) debe usar el **Access Token de la pestaña Prueba** al probar con banner Test.

---

## 5. Etapas de integración (barra ~25 % — «Realizar integración»)

Orden según doc [Resumen Checkout Pro](https://www.mercadopago.com.pe/developers/es/docs/checkout-pro-preferences/overview).

**Paso 1 «Crear preferencia»:** no es un formulario en el panel; es API en cada recarga. Marcar **Ya lo hice** cuando la app abra checkout. Detalle: `docs/mercadopago-hercom-app.md`.

| Etapa panel | Estado Hercom | Notas |
|-------------|---------------|-------|
| Configurar ambiente de desarrollo | Parcial | Token en Convex; comprador test en panel |
| 1. Crear preferencia | Hecho en código | `mpCreateCheckoutPreference` → botón **Ya lo hice** |
| 2. Frontend web/móvil | Hecho (móvil) | URL + `expo-web-browser`, no SDK web |
| 3. Notificaciones | Hecho | Webhook ✓ en checklist si URL registrada |
| URLs de retorno | Hecho | `choferes://checkout/wallet` |
| SDK frontend | N/A mobile | Reemplazado por abrir URL (válido Checkout Pro mobile) |
| Notificaciones | Hecho en código + webhook registrado | Revisar **NOTIFICACIONES → Webhooks** |
| Probar integración | En curso | Seguir doc test-purchases arriba |
| Salir a producción | Pendiente | Credenciales productivas aún no activadas |

---

## 6. Otras entradas del menú global (captura “Gestión de integraciones”)

| Menú lateral global | Uso |
|---------------------|-----|
| **Integraciones y accesos** | Lista de apps (HercomRecarga) |
| **Cuentas de prueba** | Vista **global** de todas las cuentas test (misma info que dentro de la app) |
| **Notificaciones IPN** | Vista global IPN; para Checkout Pro actual preferir **Webhooks** dentro de la app |

---

## 7. MCP Server (panel)

Caja “Acelera tu integración” → **Explorar MCP**: conecta Cursor al MCP de MP (OAuth).  
Herramientas útiles: `application_list`, `get_credentials`, `save_webhook`, `search_documentation`, `notifications_history`.

No sustituye el panel para login del **comprador de prueba** en el checkout.

---

## 8. Checklist rápido demo gerencia

1. Panel → HercomRecarga → **Cuentas de prueba → Comprador** (anotar usuario/clave).
2. **Credenciales → Prueba** coincide con Convex.
3. **Webhooks** con URL `…/mercadopago/webhook`.
4. App → recarga S/10 → checkout **Test**.
5. Demo saldo: **Dinero disponible** o tarjeta **APRO**.
6. Demo Yape: mostrar flujo + mensaje **pendiente** (éxito según doc).

---

## 9. Enlaces doc ↔ panel

| Tema | Documentación |
|------|----------------|
| Compras de prueba | https://www.mercadopago.com.pe/developers/es/docs/checkout-pro-preferences/integration-test/test-purchases |
| Intro prueba / comprador | https://www.mercadopago.com.pe/developers/es/docs/checkout-pro-preferences/integration-test/introduction |
| Cuentas de prueba (general) | https://www.mercadopago.com.pe/developers/es/docs/your-integrations/test/accounts |
| Tarjetas de prueba | https://www.mercadopago.com.pe/developers/es/docs/your-integrations/test/cards |
| Notificaciones | https://www.mercadopago.com.pe/developers/es/docs/checkout-pro-preferences/payment-notifications |
| App en panel | https://www.mercadopago.com.pe/developers/panel/app/8286191174852687 |

---

*Actualizar este archivo si cambian nombres de menú en el panel MP o el deployment Convex.*