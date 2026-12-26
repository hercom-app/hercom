# Inventario de código

Lo que Hercom escribe y mantiene. Las dependencias instaladas no entran aquí: están en la sección 9.

## 1. Cantidades

Medido en disco el 5 de diciembre de 2026, sin contar `node_modules`, cachés de build ni secretos locales.

| N.º | Qué | Cantidad |
| --- | --- | --- |
| 1.1 | Carpetas nuestras | 60 |
| 1.2 | Archivos nuestros | 392 |
| 1.3 | De esos, código (`.ts`, `.tsx`, `.js`, `.css`) | 325 |
| 1.4 | De esos, imágenes | 22 |
| 1.5 | De esos, configuración y documentos | 45 |
| 1.6 | Carpetas de dependencias (`node_modules`) | 10.943 |

Los 325 archivos de código están en uso: los importa una pantalla, son la entrada de una app, o son una función de Convex que la app llama. Lo que no tenía ninguna llamada se eliminó. La lista numerada de los 392 está en la sección 10. Las 60 carpetas están en la sección 3.

## 2. Arquitectura

Un solo repositorio (pnpm + Turborepo). Tres aplicaciones leen y escriben la misma base Convex. No hay un servidor propio aparte de Convex.

```
apps/web-admin      panel interno (Vite). Se publica en Vercel.
apps/landing-page   web pública (Next): marketing, legales, cotización, mapa en vivo.
apps/mobile         app de cliente y chofer (Expo).

packages/backend    esquema, reglas y funciones de Convex. Las tres apps lo importan.
packages/brand      enlaces y marca compartidos.
packages/legal      textos legales compartidos. La app y la landing importan el mismo módulo.
```

El panel y la landing se despliegan en Vercel al hacer push. La app móvil sale por EAS (Expo). La base de producción es el deployment Convex `lovable-kudu-343`.

Raíz del repo, archivos que sí son nuestros:

| Archivo | Qué es |
| --- | --- |
| `package.json` | Scripts del monorepo (`dev`, `web:admin`, `mobile`). Declara Turborepo. |
| `pnpm-workspace.yaml` | Dice que `apps/*` y `packages/*` son paquetes del workspace. |
| `turbo.json` | Cómo se encadenan `dev`, `build` y `typecheck`. |
| `tsconfig.base.json` | TypeScript compartido. |
| `.npmrc` | Configuración de pnpm. |
| `.gitignore` | Qué no entra a git (`node_modules`, builds, `.env` locales). |
| `README.md` | Cómo está armado el repo y cómo se arranca. |

## 3. Carpetas nuestras

| Carpeta | Qué guarda |
| --- | --- |
| `apps/web-admin` | Panel interno. |
| `apps/web-admin/src` | Pantallas, componentes y helpers del panel. |
| `apps/web-admin/src/views` | Una vista por sección del menú. |
| `apps/web-admin/src/components` | Piezas reutilizables del panel. |
| `apps/web-admin/src/components/icons` | Iconos del formulario de acceso. |
| `apps/web-admin/src/lib` | Filtros, estilos, sesión, textos. |
| `apps/web-admin/public` | Logo del panel. |
| `apps/landing-page` | Sitio público. |
| `apps/landing-page/app` | Rutas de Next. |
| `apps/landing-page/app/(marketing)` | Páginas de marketing y legales. |
| `apps/landing-page/app/live` | Mapa público de un viaje compartido. |
| `apps/landing-page/components` | Navbar, footer, formulario de cotización, mapa. |
| `apps/landing-page/lib` | Cliente Convex y textos de servicios. |
| `apps/landing-page/config` | Fuente y datos del sitio. |
| `apps/landing-page/assets` y `public` | Imágenes y logos. |
| `apps/landing-page/styles` | CSS global. |
| `apps/mobile` | App Expo. |
| `apps/mobile/src/screens` | Pantallas completas (inicio, cliente, chofer, login). |
| `apps/mobile/src/components` | UI de la app, por flujo (pedido, chofer, billetera, viaje). |
| `apps/mobile/src/lib` | Mapas, Places, GPS, borradores, errores. |
| `apps/mobile/src/hooks` | GPS en vivo, radio de oferta, botón atrás, actualización EAS. |
| `apps/mobile/src/contexts` | Modo cliente/chofer y tema. |
| `apps/mobile/src/constants` | Tema, contactos de ayuda, categorías de licencia. |
| `apps/mobile/assets` | Icono, splash y fotos de la app. |
| `packages/backend/convex` | Funciones que corre la base. |
| `packages/backend/convex/data` | Catálogo de Perú, zonas de Lima y Callao, países. |
| `packages/backend/convex/lib` | Reglas puras: precio, acceso, comisión, Mercado Pago. |
| `packages/brand` | Un módulo de enlaces sociales. |
| `packages/legal` | Política y términos. `packages/legal/scripts` solo verifica que esos textos exporten bien. |
| `docs` | Tres documentos: reglas de negocio, diccionario de datos y este inventario. |
| `scripts` | Tres ayudas de esta PC: instalar Node/Git, un git de respaldo y el túnel de Expo. |
| `.cursor/rules` | Regla del editor: no esperar builds largos en el chat. |


Las 60, en este orden:

1. `.cursor`
2. `.cursor/rules`
3. `apps`
4. `apps/landing-page`
5. `apps/landing-page/.vscode`
6. `apps/landing-page/app`
7. `apps/landing-page/app/(marketing)`
8. `apps/landing-page/app/(marketing)/cliente`
9. `apps/landing-page/app/(marketing)/contactanos`
10. `apps/landing-page/app/(marketing)/cuidando-vidas`
11. `apps/landing-page/app/(marketing)/nosotros`
12. `apps/landing-page/app/(marketing)/politica-de-privacidad`
13. `apps/landing-page/app/(marketing)/servicios`
14. `apps/landing-page/app/(marketing)/servicios/[slug]`
15. `apps/landing-page/app/(marketing)/terminos-choferes`
16. `apps/landing-page/app/(marketing)/terminos-pasajeros`
17. `apps/landing-page/app/(marketing)/terminos-y-condiciones`
18. `apps/landing-page/app/(marketing)/viajes-corporativos`
19. `apps/landing-page/app/live`
20. `apps/landing-page/app/live/[token]`
21. `apps/landing-page/assets`
22. `apps/landing-page/components`
23. `apps/landing-page/components/live`
24. `apps/landing-page/config`
25. `apps/landing-page/lib`
26. `apps/landing-page/public`
27. `apps/landing-page/styles`
28. `apps/landing-page/types`
29. `apps/mobile`
30. `apps/mobile/assets`
31. `apps/mobile/assets/images`
32. `apps/mobile/assets/images/safety`
33. `apps/mobile/src`
34. `apps/mobile/src/components`
35. `apps/mobile/src/components/driver`
36. `apps/mobile/src/components/request`
37. `apps/mobile/src/components/uber`
38. `apps/mobile/src/components/wallet`
39. `apps/mobile/src/constants`
40. `apps/mobile/src/contexts`
41. `apps/mobile/src/hooks`
42. `apps/mobile/src/lib`
43. `apps/mobile/src/screens`
44. `apps/web-admin`
45. `apps/web-admin/public`
46. `apps/web-admin/src`
47. `apps/web-admin/src/components`
48. `apps/web-admin/src/components/icons`
49. `apps/web-admin/src/lib`
50. `apps/web-admin/src/views`
51. `docs`
52. `packages`
53. `packages/backend`
54. `packages/backend/convex`
55. `packages/backend/convex/data`
56. `packages/backend/convex/lib`
57. `packages/brand`
58. `packages/legal`
59. `packages/legal/scripts`
60. `scripts`
## 4. Panel interno (`apps/web-admin`)

Entra por `index.html` → `src/main.tsx` → `src/App.tsx`. `App.tsx` decide la sección según el rol. Vite está en `vite.config.ts`. El deploy está en `vercel.json`.

| Archivo | Qué hace |
| --- | --- |
| `src/App.tsx` | Sesión, menú y qué vista se muestra. Operaciones no entra a maestros. |
| `src/components/AdminSidebar.tsx` | Menú lateral. |
| `src/components/AdminNav.tsx` | Nombres de las secciones. |
| `src/components/AdminLayout.tsx` | Título, tarjeta, tabla, vacío y «Limpiar filtros». |
| `src/components/AdminRegionFilters.tsx` | Filtro país → departamento → provincia → zona → distrito. |
| `src/components/AdminSessionManager.tsx` | Cierra la sesión a los 30 minutos sin uso. |
| `src/components/AdminPagination.tsx` | Páginas de las tablas. |
| `src/components/SignInForm.tsx` | Correo y contraseña. |
| `src/components/RegionFields.tsx` | Departamento, provincia y distrito en formularios. |
| `src/components/ServicesBoard.tsx` | Tablero de viajes. |
| `src/components/ServiceLivePanel.tsx` | Detalle y mapa de un viaje. |
| `src/components/LiveTripMap.tsx` | Mapa Leaflet. |
| `src/components/ServiceRouteDetailModal.tsx` | Ruta GPS archivada. |
| `src/components/PaymentsPanel.tsx` | Pagos del saldo del viaje. |
| `src/components/PayoutsPanel.tsx` | Liquidaciones viejas. |
| `src/components/DriverDossierPanel.tsx` | Expediente del chofer. |
| `src/components/DriverServicesHistory.tsx` | Historial de viajes de un chofer. |
| `src/components/DistrictPricingRulesPanel.tsx` | Comisión o tope por distrito. Solo gerencia. |
| `src/components/PremiumServiceForm.tsx` | Viaje premium cargado a mano. |
| `src/components/CorporateQuoteAdminForm.tsx` | Requerimiento corporativo cargado a mano. |
| `src/components/QuoteRequirementView.tsx` | Lectura del requerimiento. |
| `src/components/QuoteOfferView.tsx` | Armar y enviar la cotización. |
| `src/components/QuoteRequirementSummary.tsx` | Resumen del requerimiento. |
| `src/components/QuotePdfPreview.tsx` | Vista previa del PDF de la oferta. |
| `src/components/TripReviewFacts.tsx` | Datos fijos de un viaje para revisar. |
| `src/components/TruncatedAddressCell.tsx` | Dirección cortada en una celda. |
| `src/views/DriversView.tsx` | Choferes y postulaciones. |
| `src/views/ServicesView.tsx` | Servicios en vivo. |
| `src/views/MarketsView.tsx` | Moneda, tipo de cambio y tarifa. Solo gerencia. |
| `src/views/PromotionsView.tsx` | Promociones. Solo gerencia. |
| `src/views/TopUpsView.tsx` | Recargas de billetera. |
| `src/views/AccountsView.tsx` | Cuentas de personal y clientes. |
| `src/views/TeamView.tsx` | Alta de admin y de RR. HH. por zona. |
| `src/views/QuotesView.tsx` | Servicios premium / cotizaciones. |
| `src/views/SupportView.tsx` | Chat con usuarios. |
| `src/views/AppErrorsView.tsx` | Errores reportados por la app. |
| `src/lib/adminFilters.ts` | Estado del filtro geográfico. |
| `src/lib/adminUi.ts` | Clases visuales (botones, tablas, campos). |
| `src/lib/adminSessionPolicy.ts` | Tiempos de la sesión del panel. |
| `src/lib/quoteStatus.ts` | Estados de una cotización. |
| `src/lib/serviceLabels.ts` | Nombres de estados de viaje. |
| `src/lib/liveTrip.ts` | Textos del viaje en vivo. |
| `src/lib/formatDateTime.ts` | Fechas en hora de Lima. |
| `src/lib/pagination.ts` | Corte de páginas. |
| `src/lib/convexError.ts` | Mensaje legible de un error de Convex. |
| `src/lib/officialDocuments.ts` | Nombres de documentos del chofer. |
| `src/index.css` | Estilos base y campos plateados. |
| `tailwind.config.js` | Tokens de color y sombra. |

## 5. Web pública (`apps/landing-page`)

| Archivo | Qué hace |
| --- | --- |
| `app/layout.tsx` | HTML raíz, fuente y proveedores. |
| `app/providers.tsx` | Cliente Convex para el sitio. |
| `app/error.tsx` | Pantalla si una página falla. |
| `app/robots.ts` y `app/sitemap.ts` | SEO. |
| `app/(marketing)/page.tsx` | Inicio. |
| `app/(marketing)/layout.tsx` | Navbar y footer de marketing. |
| `app/(marketing)/cliente/page.tsx` | Página para quien pide chofer. |
| `app/(marketing)/nosotros/page.tsx` | La empresa. |
| `app/(marketing)/contactanos/page.tsx` | Contacto. |
| `app/(marketing)/cuidando-vidas/page.tsx` | Seguridad. |
| `app/(marketing)/servicios/page.tsx` | Listado de servicios. |
| `app/(marketing)/servicios/[slug]/page.tsx` | Un servicio. |
| `app/(marketing)/viajes-corporativos/page.tsx` | Cotización corporativa. |
| `app/(marketing)/politica-de-privacidad/page.tsx` | Privacidad. |
| `app/(marketing)/terminos-y-condiciones/page.tsx` | Términos generales. |
| `app/(marketing)/terminos-pasajeros/page.tsx` | Términos de pasajeros. |
| `app/(marketing)/terminos-choferes/page.tsx` | Términos de choferes. |
| `app/live/page.tsx` y `app/live/[token]/page.tsx` | Mapa de un viaje compartido. |
| `components/navbar.tsx`, `footer.tsx`, `page-hero.tsx` | Cromo del sitio. |
| `components/corporate-quote-form.tsx` | Formulario de cotización. Solo sugiere Lima y Callao. |
| `components/faqs.tsx`, `icons.tsx` | Preguntas frecuentes e iconos de la home. |
| `components/legal-document.tsx` | Render de un texto de `packages/legal`. |
| `components/live/LiveTripMap.tsx` y `LiveTripViewer.tsx` | Mapa público. |
| `components/locale-select.tsx`, `social-links.tsx`, `store-badges.tsx` | Idioma, redes y tiendas. |
| `lib/convex.ts`, `convexApi.ts`, `convexError.ts` | Llamadas a Convex. |
| `lib/driverServices.ts` | Textos de los tipos de chofer. |
| `lib/liveTrip.ts` | Datos del viaje compartido. |
| `lib/utils.ts` | Utilidad de clases CSS. |
| `config/site.ts` | Nombre, URL y navegación. |
| `config/fonts.ts` | Fuente. |
| `next.config.js`, `tailwind.config.ts`, `vercel.json` | Build y deploy. |

## 6. App móvil (`apps/mobile`)

Arranque: `index.ts` → `App.tsx`. La configuración de Expo está en `app.json` y `app.config.js`. El build de tienda está en `eas.json`.

Pantallas: `HomeScreen` (entrada), `SignInScreen`, `ClientDashboard` (pedir y seguir un viaje), `ClientFaqScreen`, `ClientIdentityForm`, `ClientSecurityScreen`, `ClientSettingsScreen`, `DriverRegisterScreen`, `DriverDashboard`, `ChecklistRecojoScreen`, `SupportChatScreen`.

El pedido del cliente está en `src/components/request/` (hoja de inicio, mapa, pin, horario, lugares guardados). El chofer está en `src/components/driver/` (pestañas de pedidos, ingresos, perfil, radio). La billetera está en `src/components/wallet/` (saldo, recarga Mercado Pago). El viaje en curso estilo mapa está en `src/components/uber/`.

`src/lib/googlePlaces.ts` restringe las sugerencias de dirección a Lima y Callao. `googleGeocoding.ts`, `deviceGeocoding.ts` y `pickupLocation.ts` resuelven la dirección del GPS. En el alta del chofer, `DriverRegionFields.tsx` pide país, departamento, provincia, zona y después distrito.

## 7. Backend (`packages/backend/convex`)

Cada archivo es un módulo de Convex. La app llama a estas funciones. No hay scripts sueltos de limpieza.

| Archivo | Qué hace |
| --- | --- |
| `schema.ts` | Las 33 tablas y sus campos. |
| `auth.ts` y `auth.config.ts` | Login con Google, correo y código de 6 dígitos, o correo y contraseña (panel). |
| `users.ts` | Perfil, rol y contexto del panel (`canManageMasters`). |
| `drivers.ts` | Perfil operativo del chofer. |
| `driverApplications.ts` | Postulación. Rechaza regiones fuera de Lima y Callao. |
| `driverWallets.ts`, `walletTopUps.ts`, `walletTopUpOrders.ts` | Saldo y recarga. |
| `driverMoney.ts` | Cuentas de cobro del chofer. |
| `services.ts` | Crear y mover un viaje. Rechaza origen o destino fuera de cobertura. |
| `serviceOffers.ts` | Ofertas de precio. |
| `serviceExtensions.ts` | Horas extra. |
| `serviceMessages.ts` | Chat del viaje. |
| `serviceChecklists.ts` | Checklist de recojo. |
| `serviceRatings.ts` | Estrellas. |
| `serviceTracking.ts` y `serviceRouteArchives.ts` | GPS en vivo y ruta guardada. |
| `payments.ts` y `payouts.ts` | Saldo del viaje y liquidación vieja. |
| `markets.ts` y `districtPricingRules.ts` | Tipo de cambio, tarifa y reglas por distrito. Solo gerencia. |
| `promotions.ts` | Campañas. Solo gerencia. |
| `notifications.ts` | Avisos in-app. |
| `support.ts` | Chat con operaciones. |
| `savedPlaces.ts` | Casa y favoritos. |
| `geo.ts` | Combos geográficos. Solo departamentos y provincias de operación. |
| `corporateQuotes.ts`, `quoteMail.ts` | Cotización y correo. |
| `appErrors.ts`, `adminLogs.ts` | Errores de la app y del panel. |
| `factiliza.ts`, `verificape.ts`, `reniec.ts` | Consulta de DNI y licencia. |
| `http.ts`, `mercadopagoWebhookHttp.ts` | Webhook de Mercado Pago. |
| `crons.ts` | Tareas programadas (viajes no atendidos, archivo de rutas). |
| `tripSummary.ts` | Resumen de un viaje. |
| `data/limaZones.ts` | Las 5 zonas y la regla de cobertura. |
| `data/peruLocations.ts` | Departamentos, provincias y distritos de Perú. |
| `data/countryCatalog.ts` | Países que el sistema conoce. Hoy opera Perú. |
| `lib/*` | Cálculos sin base de datos: precio, noche, comisión, acceso por distrito, nombre, edad, PDF de cotización, Mercado Pago. |

`lib/auth.ts` separa gerencia (`requireMasterAdmin`, `requireTeamEditor`) de operaciones. Operaciones no edita moneda, promociones ni equipo; ve esas secciones en solo lectura (RN-070).

## 8. Qué se quitó

No los llamaba ninguna pantalla. Eran comandos de una sola vez para cargar datos demo, borrar viajes, crear o borrar usuarios y revisar la base a mano.

- `convex/seed.ts`
- `convex/seedHrCleanup.ts`
- `convex/seedOwner.ts`
- `convex/zoneAdmins.ts`
- `scripts/setup-convex-expo.ps1` (creaba un proyecto Convex nuevo y cargaba el demo)
- `scripts/verify-convex.ps1` (revisaba la PC y las URLs)
- `expo-log.txt` (un log suelto)

También salieron pantallas que ninguna ruta abría: ingresos y viajes premium del panel (la vista vigente de premium es Cotizaciones), el panel viejo de promociones, el listado de recargas del día, piezas de login que el formulario ya no usa, y en la app el logo suelto, el selector de región anterior y la pantalla de postulación en espera (el aviso quedó en el botón de modo chofer). En la landing salieron el contador, el botón de Play suelto y los estilos de plantilla. En Convex salió `reports.ts` y los comandos de una sola vez que borraban viajes, billeteras o habilitaban un correo a mano.

Siguen en `scripts/`, porque esta PC los usa para trabajar: `install-dev-tools.ps1`, `git.ps1` y `start-mobile-tunnel.ps1`.

## 9. Dependencias y generados: no se editan

| Ruta | Qué es |
| --- | --- |
| `node_modules/` en la raíz, en cada app y en cada paquete | Código de terceros instalado por pnpm. 10.943 carpetas. No está en git. |
| `pnpm-lock.yaml` | Lista exacta de versiones. La reescribe `pnpm install`. |
| `apps/landing-page/bun.lockb` | Candado viejo de bun en la landing. No se edita a mano. |
| `packages/backend/convex/_generated/` | Tipos que Convex regenera (`api.d.ts`, `api.js`, `dataModel.d.ts`, `server.d.ts`, `server.js`). |
| `apps/landing-page/next-env.d.ts` | Tipos que Next regenera al arrancar. |
| `apps/*/tsconfig.tsbuildinfo` | Caché de TypeScript. No entra a git. |
| `.env`, `.env.local` | Secretos de esta PC (Convex, Google, Mercado Pago). No se editan como código y no se suben. |
| `apps/landing-page/.next/` | Build local de Next. |
| `apps/web-admin/dist/`, `apps/mobile/dist/` y `dist-verify/` | Salida de compilación. |
| `apps/mobile/.expo/` | Caché de Expo. |
| `.turbo/` | Caché de Turborepo. |
| `apps/web-admin/.vercel/` | Enlace local al proyecto de Vercel. |
| `.git/` | Historial de git. |

`package.json` de cada paquete sí es nuestro: ahí se declara qué dependencia se usa. La carpeta `node_modules` es solo el resultado de instalar esa declaración.

## 10. Índice numerado de archivos

392 archivos. El número es el de esta lista. No incluye dependencias, builds, tipos generados ni secretos locales.

1. `.cursor/rules/no-esperar-builds.mdc`
2. `.gitignore`
3. `.npmrc`
4. `README.md`
5. `apps/landing-page/.eslintignore`
6. `apps/landing-page/.eslintrc.json`
7. `apps/landing-page/.gitignore`
8. `apps/landing-page/.npmrc`
9. `apps/landing-page/.vscode/settings.json`
10. `apps/landing-page/LICENSE`
11. `apps/landing-page/README.md`
12. `apps/landing-page/app/(marketing)/cliente/page.tsx`
13. `apps/landing-page/app/(marketing)/contactanos/page.tsx`
14. `apps/landing-page/app/(marketing)/cuidando-vidas/page.tsx`
15. `apps/landing-page/app/(marketing)/layout.tsx`
16. `apps/landing-page/app/(marketing)/nosotros/page.tsx`
17. `apps/landing-page/app/(marketing)/page.tsx`
18. `apps/landing-page/app/(marketing)/politica-de-privacidad/page.tsx`
19. `apps/landing-page/app/(marketing)/servicios/[slug]/page.tsx`
20. `apps/landing-page/app/(marketing)/servicios/page.tsx`
21. `apps/landing-page/app/(marketing)/terminos-choferes/page.tsx`
22. `apps/landing-page/app/(marketing)/terminos-pasajeros/page.tsx`
23. `apps/landing-page/app/(marketing)/terminos-y-condiciones/page.tsx`
24. `apps/landing-page/app/(marketing)/viajes-corporativos/page.tsx`
25. `apps/landing-page/app/error.tsx`
26. `apps/landing-page/app/layout.tsx`
27. `apps/landing-page/app/live/[token]/page.tsx`
28. `apps/landing-page/app/live/page.tsx`
29. `apps/landing-page/app/providers.tsx`
30. `apps/landing-page/app/robots.ts`
31. `apps/landing-page/app/sitemap.ts`
32. `apps/landing-page/assets/cliente_background.png`
33. `apps/landing-page/assets/contactanos_background.png`
34. `apps/landing-page/assets/logo_inverted.png`
35. `apps/landing-page/assets/nosotros_background.png`
36. `apps/landing-page/assets/paso-no-manejes.jpg`
37. `apps/landing-page/assets/paso-toma.jpg`
38. `apps/landing-page/assets/servicios_background.png`
39. `apps/landing-page/assets/splash.jpg`
40. `apps/landing-page/bun.lockb`
41. `apps/landing-page/components/corporate-quote-form.tsx`
42. `apps/landing-page/components/faqs.tsx`
43. `apps/landing-page/components/footer.tsx`
44. `apps/landing-page/components/icons.tsx`
45. `apps/landing-page/components/legal-document.tsx`
46. `apps/landing-page/components/live/LiveTripMap.tsx`
47. `apps/landing-page/components/live/LiveTripViewer.tsx`
48. `apps/landing-page/components/locale-select.tsx`
49. `apps/landing-page/components/navbar.tsx`
50. `apps/landing-page/components/page-hero.tsx`
51. `apps/landing-page/components/social-links.tsx`
52. `apps/landing-page/components/store-badges.tsx`
53. `apps/landing-page/config/fonts.ts`
54. `apps/landing-page/config/site.ts`
55. `apps/landing-page/lib/convex.ts`
56. `apps/landing-page/lib/convexApi.ts`
57. `apps/landing-page/lib/convexError.ts`
58. `apps/landing-page/lib/driverServices.ts`
59. `apps/landing-page/lib/liveTrip.ts`
60. `apps/landing-page/lib/utils.ts`
61. `apps/landing-page/next-env.d.ts`
62. `apps/landing-page/next.config.js`
63. `apps/landing-page/package.json`
64. `apps/landing-page/postcss.config.js`
65. `apps/landing-page/public/favicon.ico`
66. `apps/landing-page/public/logo-inverted.png`
67. `apps/landing-page/public/logo.png`
68. `apps/landing-page/public/solicitud-recibida.svg`
69. `apps/landing-page/styles/globals.css`
70. `apps/landing-page/tailwind.config.ts`
71. `apps/landing-page/tsconfig.json`
72. `apps/landing-page/types/index.ts`
73. `apps/landing-page/vercel.json`
74. `apps/mobile/App.tsx`
75. `apps/mobile/app.config.js`
76. `apps/mobile/app.json`
77. `apps/mobile/assets/images/adaptive-icon.png`
78. `apps/mobile/assets/images/car-damage-diagram.png`
79. `apps/mobile/assets/images/hercom-mark.png`
80. `apps/mobile/assets/images/icon.png`
81. `apps/mobile/assets/images/login-map-blue.jpg`
82. `apps/mobile/assets/images/safety/conciencia-accidente.jpg`
83. `apps/mobile/assets/images/splash-icon.png`
84. `apps/mobile/assets/images/splash-solid.png`
85. `apps/mobile/babel.config.js`
86. `apps/mobile/eas.json`
87. `apps/mobile/global.css`
88. `apps/mobile/index.ts`
89. `apps/mobile/metro.config.js`
90. `apps/mobile/nativewind-env.d.ts`
91. `apps/mobile/package.json`
92. `apps/mobile/src/components/AccountScreenShell.tsx`
93. `apps/mobile/src/components/AddressAutocomplete.tsx`
94. `apps/mobile/src/components/AdvancePayoutModal.tsx`
95. `apps/mobile/src/components/AppErrorBoundary.tsx`
96. `apps/mobile/src/components/AppErrorBridge.tsx`
97. `apps/mobile/src/components/AppModal.tsx`
98. `apps/mobile/src/components/AuthSessionGuard.tsx`
99. `apps/mobile/src/components/AvailabilityToggle.tsx`
100. `apps/mobile/src/components/BrandSplash.tsx`
101. `apps/mobile/src/components/CarDamageCanvas.tsx`
102. `apps/mobile/src/components/ClientPendingRating.tsx`
103. `apps/mobile/src/components/ClientSocialLinks.tsx`
104. `apps/mobile/src/components/ClientTripPaymentBreakdown.tsx`
105. `apps/mobile/src/components/DocumentPreviewModal.tsx`
106. `apps/mobile/src/components/DrawerIcons.tsx`
107. `apps/mobile/src/components/DriverExtensionCard.tsx`
108. `apps/mobile/src/components/DriverModeButton.tsx`
109. `apps/mobile/src/components/DriverMyData.tsx`
110. `apps/mobile/src/components/DriverOfferModal.tsx`
111. `apps/mobile/src/components/DriverPayoutConfig.tsx`
112. `apps/mobile/src/components/DriverRegionFields.tsx`
113. `apps/mobile/src/components/EditTripLocationsModal.tsx`
114. `apps/mobile/src/components/ExtendTripPanel.tsx`
115. `apps/mobile/src/components/FirstTripsFare.tsx`
116. `apps/mobile/src/components/GoogleSignInButton.tsx`
117. `apps/mobile/src/components/HamburgerButton.tsx`
118. `apps/mobile/src/components/HelpFab.tsx`
119. `apps/mobile/src/components/LegalDocumentModal.tsx`
120. `apps/mobile/src/components/LiveShareLinkListener.tsx`
121. `apps/mobile/src/components/LiveTripMapModal.tsx`
122. `apps/mobile/src/components/NotificationBridge.tsx`
123. `apps/mobile/src/components/OfficialDocumentHint.tsx`
124. `apps/mobile/src/components/PassengerBanner.tsx`
125. `apps/mobile/src/components/PendingRegistrationSubmit.tsx`
126. `apps/mobile/src/components/RateServiceStars.tsx`
127. `apps/mobile/src/components/ServiceCard.tsx`
128. `apps/mobile/src/components/ServiceScheduleNotice.tsx`
129. `apps/mobile/src/components/SideDrawer.tsx`
130. `apps/mobile/src/components/SignInScreenBackground.tsx`
131. `apps/mobile/src/components/SlideToConfirm.tsx`
132. `apps/mobile/src/components/ThemeToggle.tsx`
133. `apps/mobile/src/components/TripChatSheet.tsx`
134. `apps/mobile/src/components/TripPaymentMethodPicker.tsx`
135. `apps/mobile/src/components/TripSummaryModal.tsx`
136. `apps/mobile/src/components/VehicleChecklistPhotos.tsx`
137. `apps/mobile/src/components/driver/DriverChatsTab.tsx`
138. `apps/mobile/src/components/driver/DriverIncomeTab.tsx`
139. `apps/mobile/src/components/driver/DriverProfileTab.tsx`
140. `apps/mobile/src/components/driver/DriverRadiusSheet.tsx`
141. `apps/mobile/src/components/driver/DriverRequestsTab.tsx`
142. `apps/mobile/src/components/driver/DriverSafetyCenterSheet.tsx`
143. `apps/mobile/src/components/driver/DriverServiceHome.tsx`
144. `apps/mobile/src/components/driver/DriverSheet.tsx`
145. `apps/mobile/src/components/driver/DriverTabBar.tsx`
146. `apps/mobile/src/components/driver/SegmentedTabs.tsx`
147. `apps/mobile/src/components/driver/driverUi.tsx`
148. `apps/mobile/src/components/request/HomePlaceModals.tsx`
149. `apps/mobile/src/components/request/HomeRequestSheet.tsx`
150. `apps/mobile/src/components/request/HomeSafetySection.tsx`
151. `apps/mobile/src/components/request/HomeScrollSheet.tsx`
152. `apps/mobile/src/components/request/HomeServicesRail.tsx`
153. `apps/mobile/src/components/request/HomeTripCard.tsx`
154. `apps/mobile/src/components/request/LocationAccessPrompt.tsx`
155. `apps/mobile/src/components/request/PinPickerScreen.tsx`
156. `apps/mobile/src/components/request/RouteIcons.tsx`
157. `apps/mobile/src/components/request/ServiceSchedulePicker.tsx`
158. `apps/mobile/src/components/request/UserLocationDot.tsx`
159. `apps/mobile/src/components/tactical.tsx`
160. `apps/mobile/src/components/uber/ClientActiveTripSheet.tsx`
161. `apps/mobile/src/components/uber/CommunicationRow.tsx`
162. `apps/mobile/src/components/uber/DriverInfoCard.tsx`
163. `apps/mobile/src/components/uber/FloatingCircleButton.tsx`
164. `apps/mobile/src/components/uber/LocationChip.tsx`
165. `apps/mobile/src/components/uber/MapScreenLayout.tsx`
166. `apps/mobile/src/components/uber/TripEtaHeader.tsx`
167. `apps/mobile/src/components/uber/TripSecurityPin.tsx`
168. `apps/mobile/src/components/uber/UberBottomSheet.tsx`
169. `apps/mobile/src/components/uber/UberScreenHeader.tsx`
170. `apps/mobile/src/components/uber/index.ts`
171. `apps/mobile/src/components/ui.tsx`
172. `apps/mobile/src/components/wallet/DriverWalletTopUpView.tsx`
173. `apps/mobile/src/components/wallet/MercadoPagoMark.tsx`
174. `apps/mobile/src/components/wallet/WalletScreenTransition.tsx`
175. `apps/mobile/src/components/wallet/YangoWalletHeader.tsx`
176. `apps/mobile/src/components/wallet/walletUiTheme.ts`
177. `apps/mobile/src/constants/helpContacts.ts`
178. `apps/mobile/src/constants/homeAssets.ts`
179. `apps/mobile/src/constants/officialDocuments.ts`
180. `apps/mobile/src/constants/peruLicenseCategories.ts`
181. `apps/mobile/src/constants/theme.ts`
182. `apps/mobile/src/contexts/AppModeContext.tsx`
183. `apps/mobile/src/contexts/ThemeContext.tsx`
184. `apps/mobile/src/hooks/useAndroidBackHandler.ts`
185. `apps/mobile/src/hooks/useDriverLiveTracking.ts`
186. `apps/mobile/src/hooks/useDriverOfferLocation.ts`
187. `apps/mobile/src/hooks/useEasUpdate.ts`
188. `apps/mobile/src/lib/addressDraft.ts`
189. `apps/mobile/src/lib/age.ts`
190. `apps/mobile/src/lib/appErrorReporter.ts`
191. `apps/mobile/src/lib/appMode.ts`
192. `apps/mobile/src/lib/backgroundTripTracking.ts`
193. `apps/mobile/src/lib/clientRequestDraft.ts`
194. `apps/mobile/src/lib/clientServiceMoney.ts`
195. `apps/mobile/src/lib/convexErrorMessage.ts`
196. `apps/mobile/src/lib/deviceGeocoding.ts`
197. `apps/mobile/src/lib/driverRegistration.ts`
198. `apps/mobile/src/lib/driverRegistrationValidation.ts`
199. `apps/mobile/src/lib/driverWalletDisplay.ts`
200. `apps/mobile/src/lib/googleGeocoding.ts`
201. `apps/mobile/src/lib/googleMapsConfig.ts`
202. `apps/mobile/src/lib/googlePlaces.ts`
203. `apps/mobile/src/lib/liveShareUrl.ts`
204. `apps/mobile/src/lib/nearbyHealthCenters.ts`
205. `apps/mobile/src/lib/offerWallet.ts`
206. `apps/mobile/src/lib/pickupLocation.ts`
207. `apps/mobile/src/lib/recentDestinations.ts`
208. `apps/mobile/src/lib/scheduledPickup.ts`
209. `apps/mobile/src/lib/serviceStatus.ts`
210. `apps/mobile/src/lib/tripExtension.ts`
211. `apps/mobile/src/lib/tripPaymentMethods.ts`
212. `apps/mobile/src/lib/walletTopUpFees.ts`
213. `apps/mobile/src/lib/wazeNavigation.ts`
214. `apps/mobile/src/screens/ChecklistRecojoScreen.tsx`
215. `apps/mobile/src/screens/ClientDashboard.tsx`
216. `apps/mobile/src/screens/ClientIdentityForm.tsx`
217. `apps/mobile/src/screens/ClientSecurityScreen.tsx`
218. `apps/mobile/src/screens/ClientSettingsScreen.tsx`
219. `apps/mobile/src/screens/DriverDashboard.tsx`
220. `apps/mobile/src/screens/DriverRegisterScreen.tsx`
221. `apps/mobile/src/screens/HomeScreen.tsx`
222. `apps/mobile/src/screens/SignInScreen.tsx`
223. `apps/mobile/src/screens/SupportChatScreen.tsx`
224. `apps/mobile/tailwind.config.js`
225. `apps/mobile/tsconfig.json`
226. `apps/web-admin/.gitignore`
227. `apps/web-admin/index.html`
228. `apps/web-admin/package.json`
229. `apps/web-admin/postcss.config.js`
230. `apps/web-admin/public/hercom-logo.png`
231. `apps/web-admin/public/hercom-mark.png`
232. `apps/web-admin/src/App.tsx`
233. `apps/web-admin/src/components/AdminLayout.tsx`
234. `apps/web-admin/src/components/AdminNav.tsx`
235. `apps/web-admin/src/components/AdminPagination.tsx`
236. `apps/web-admin/src/components/AdminRegionFilters.tsx`
237. `apps/web-admin/src/components/AdminSessionManager.tsx`
238. `apps/web-admin/src/components/AdminSidebar.tsx`
239. `apps/web-admin/src/components/CorporateQuoteAdminForm.tsx`
240. `apps/web-admin/src/components/DistrictPricingRulesPanel.tsx`
241. `apps/web-admin/src/components/DriverDossierPanel.tsx`
242. `apps/web-admin/src/components/DriverServicesHistory.tsx`
243. `apps/web-admin/src/components/LiveTripMap.tsx`
244. `apps/web-admin/src/components/PaymentsPanel.tsx`
245. `apps/web-admin/src/components/PayoutsPanel.tsx`
246. `apps/web-admin/src/components/PremiumServiceForm.tsx`
247. `apps/web-admin/src/components/QuoteOfferView.tsx`
248. `apps/web-admin/src/components/QuotePdfPreview.tsx`
249. `apps/web-admin/src/components/QuoteRequirementSummary.tsx`
250. `apps/web-admin/src/components/QuoteRequirementView.tsx`
251. `apps/web-admin/src/components/RegionFields.tsx`
252. `apps/web-admin/src/components/ServiceLivePanel.tsx`
253. `apps/web-admin/src/components/ServiceRouteDetailModal.tsx`
254. `apps/web-admin/src/components/ServicesBoard.tsx`
255. `apps/web-admin/src/components/SignInForm.tsx`
256. `apps/web-admin/src/components/TripReviewFacts.tsx`
257. `apps/web-admin/src/components/TruncatedAddressCell.tsx`
258. `apps/web-admin/src/components/icons/EyeIcons.tsx`
259. `apps/web-admin/src/index.css`
260. `apps/web-admin/src/lib/adminFilters.ts`
261. `apps/web-admin/src/lib/adminSessionPolicy.ts`
262. `apps/web-admin/src/lib/adminUi.ts`
263. `apps/web-admin/src/lib/convexError.ts`
264. `apps/web-admin/src/lib/formatDateTime.ts`
265. `apps/web-admin/src/lib/liveTrip.ts`
266. `apps/web-admin/src/lib/officialDocuments.ts`
267. `apps/web-admin/src/lib/pagination.ts`
268. `apps/web-admin/src/lib/quoteStatus.ts`
269. `apps/web-admin/src/lib/serviceLabels.ts`
270. `apps/web-admin/src/main.tsx`
271. `apps/web-admin/src/views/AccountsView.tsx`
272. `apps/web-admin/src/views/AppErrorsView.tsx`
273. `apps/web-admin/src/views/DriversView.tsx`
274. `apps/web-admin/src/views/MarketsView.tsx`
275. `apps/web-admin/src/views/PromotionsView.tsx`
276. `apps/web-admin/src/views/QuotesView.tsx`
277. `apps/web-admin/src/views/ServicesView.tsx`
278. `apps/web-admin/src/views/SupportView.tsx`
279. `apps/web-admin/src/views/TeamView.tsx`
280. `apps/web-admin/src/views/TopUpsView.tsx`
281. `apps/web-admin/src/vite-env.d.ts`
282. `apps/web-admin/tailwind.config.js`
283. `apps/web-admin/tsconfig.json`
284. `apps/web-admin/tsconfig.node.json`
285. `apps/web-admin/vercel.json`
286. `apps/web-admin/vite.config.ts`
287. `docs/0 REGLAS DE NEGOCIO.md`
288. `docs/1 DICCIONARIO DATOS.md`
289. `docs/2 INVENTARIO DE CODIGO.md`
290. `package.json`
291. `packages/backend/.gitignore`
292. `packages/backend/convex/adminLogs.ts`
293. `packages/backend/convex/appErrors.ts`
294. `packages/backend/convex/auth.config.ts`
295. `packages/backend/convex/auth.ts`
296. `packages/backend/convex/corporateQuotes.ts`
297. `packages/backend/convex/crons.ts`
298. `packages/backend/convex/data/countryCatalog.ts`
299. `packages/backend/convex/data/limaZones.ts`
300. `packages/backend/convex/data/peruLocations.ts`
301. `packages/backend/convex/districtPricingRules.ts`
302. `packages/backend/convex/driverApplications.ts`
303. `packages/backend/convex/driverMoney.ts`
304. `packages/backend/convex/driverWallets.ts`
305. `packages/backend/convex/drivers.ts`
306. `packages/backend/convex/factiliza.ts`
307. `packages/backend/convex/geo.ts`
308. `packages/backend/convex/http.ts`
309. `packages/backend/convex/lib/adminAccess.ts`
310. `packages/backend/convex/lib/age.ts`
311. `packages/backend/convex/lib/auth.ts`
312. `packages/backend/convex/lib/commissionTiers.ts`
313. `packages/backend/convex/lib/constants.ts`
314. `packages/backend/convex/lib/dniLookupTypes.ts`
315. `packages/backend/convex/lib/driverFare.ts`
316. `packages/backend/convex/lib/driverLocation.ts`
317. `packages/backend/convex/lib/driverOfferDiscovery.ts`
318. `packages/backend/convex/lib/driverPayout.ts`
319. `packages/backend/convex/lib/driverPublicPhoto.ts`
320. `packages/backend/convex/lib/driverTopUpPackages.ts`
321. `packages/backend/convex/lib/factilizaResponse.ts`
322. `packages/backend/convex/lib/fetchFactilizaDni.ts`
323. `packages/backend/convex/lib/fetchFactilizaLicense.ts`
324. `packages/backend/convex/lib/fetchVerificaPeDni.ts`
325. `packages/backend/convex/lib/fetchVerificaPeLicense.ts`
326. `packages/backend/convex/lib/firstTrips.ts`
327. `packages/backend/convex/lib/geoDistance.ts`
328. `packages/backend/convex/lib/identity.ts`
329. `packages/backend/convex/lib/identityServiceErrors.ts`
330. `packages/backend/convex/lib/licenseLookupTypes.ts`
331. `packages/backend/convex/lib/liveShare.ts`
332. `packages/backend/convex/lib/markets.ts`
333. `packages/backend/convex/lib/mercadopago.ts`
334. `packages/backend/convex/lib/money.ts`
335. `packages/backend/convex/lib/nightRate.ts`
336. `packages/backend/convex/lib/offerLimits.ts`
337. `packages/backend/convex/lib/parsePeruBirthDate.ts`
338. `packages/backend/convex/lib/personName.ts`
339. `packages/backend/convex/lib/pickApiString.ts`
340. `packages/backend/convex/lib/pricing.ts`
341. `packages/backend/convex/lib/promotions.ts`
342. `packages/backend/convex/lib/quotePdf.ts`
343. `packages/backend/convex/lib/regionFilters.ts`
344. `packages/backend/convex/lib/reniecDriverQuota.ts`
345. `packages/backend/convex/lib/serviceClosure.ts`
346. `packages/backend/convex/lib/serviceRouteArchive.ts`
347. `packages/backend/convex/lib/serviceStops.ts`
348. `packages/backend/convex/lib/statusLabels.ts`
349. `packages/backend/convex/lib/vehicleChecklistPhotos.ts`
350. `packages/backend/convex/lib/walletLedger.ts`
351. `packages/backend/convex/markets.ts`
352. `packages/backend/convex/mercadopagoWebhookHttp.ts`
353. `packages/backend/convex/notifications.ts`
354. `packages/backend/convex/payments.ts`
355. `packages/backend/convex/payouts.ts`
356. `packages/backend/convex/promotions.ts`
357. `packages/backend/convex/quoteMail.ts`
358. `packages/backend/convex/reniec.ts`
359. `packages/backend/convex/savedPlaces.ts`
360. `packages/backend/convex/schema.ts`
361. `packages/backend/convex/serviceChecklists.ts`
362. `packages/backend/convex/serviceExtensions.ts`
363. `packages/backend/convex/serviceMessages.ts`
364. `packages/backend/convex/serviceOffers.ts`
365. `packages/backend/convex/serviceRatings.ts`
366. `packages/backend/convex/serviceRouteArchives.ts`
367. `packages/backend/convex/serviceTracking.ts`
368. `packages/backend/convex/services.ts`
369. `packages/backend/convex/support.ts`
370. `packages/backend/convex/tripSummary.ts`
371. `packages/backend/convex/tsconfig.json`
372. `packages/backend/convex/users.ts`
373. `packages/backend/convex/verificape.ts`
374. `packages/backend/convex/walletTopUpOrders.ts`
375. `packages/backend/convex/walletTopUps.ts`
376. `packages/backend/package.json`
377. `packages/backend/tsconfig.json`
378. `packages/brand/package.json`
379. `packages/brand/socialLinks.ts`
380. `packages/brand/tsconfig.json`
381. `packages/legal/README.md`
382. `packages/legal/legalCopy.ts`
383. `packages/legal/package.json`
384. `packages/legal/scripts/verify-exports.mjs`
385. `packages/legal/tsconfig.json`
386. `pnpm-lock.yaml`
387. `pnpm-workspace.yaml`
388. `scripts/git.ps1`
389. `scripts/install-dev-tools.ps1`
390. `scripts/start-mobile-tunnel.ps1`
391. `tsconfig.base.json`
392. `turbo.json`
