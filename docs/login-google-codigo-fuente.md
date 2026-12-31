# Login con Google: código fuente, tablas y cambios

Documento del 31 de diciembre de 2026. Describe el login con Google **como está hoy en el código**, qué se usaba cuando funcionaba, qué se rompió y por qué `/oauth-app-return` sigue publicado.

Fuente de verdad: el código. Si este texto y el código no coinciden, manda el código.

Commits de referencia:

| Commit | Fecha | Qué es |
| --- | --- | --- |
| `3d53b83` | 30 dic 2026, 21:22 | **cambio a sdk 58**. Login con retorno directo a la app. Este es el flujo que funcionaba. |
| `383ec32` | 31 dic 2026, 00:06 | **vueltas en circulo diseño y login**. Junta el diseño Figma y los archivos del rebote OAuth. El botón, en este commit, ya volvió al retorno directo. |

---

## 1. Respuesta corta

**Cuando el login funcionaba**, Convex devolvía a la app:

```text
Google → Convex → choferes://oauth?code=... → la app canjea el código
```

**Cuando se rompió**, el botón dejó de pedir ese retorno directo. Mandó a Convex a una página HTTPS:

```text
Google → Convex → https://lovable-kudu-343.convex.site/oauth-app-return?... → Chrome se queda en blanco
```

**Ahora** el botón otra vez pide el retorno directo, igual que en `3d53b83`.

La página `/oauth-app-return` **sigue publicada** porque el arreglo solo cambió el botón de la app. No se borró la ruta del backend ni de Convex producción.

El login **no está comprobado en vivo** después de restaurar el retorno directo. El último intento completo (30 dic, 23:58) cayó en la página en blanco. El de las 00:03 se cortó al apagarse el teléfono.

---

## 2. Qué usa el botón ahora

Archivo: `apps/mobile/src/components/GoogleSignInButton.tsx`.

Al pulsar **Continuar con Google**:

```42:45:apps/mobile/src/components/GoogleSignInButton.tsx
function getRedirectTo(): string {
  // Host explícito: `choferes://?code=` pierde el query en Chrome Custom Tabs.
  return Linking.createURL("oauth");
}
```

```121:136:apps/mobile/src/components/GoogleSignInButton.tsx
      const redirectTo = getRedirectTo();
      const { redirect } = await signIn("google", { redirectTo });
      // ...
      const pendingCode = waitForOAuthCode(2500);
      const browserResult = await WebBrowser.openAuthSessionAsync(
        redirect.toString(),
        redirectTo,
      );
```

`Linking.createURL("oauth")` arma la URL de vuelta. En la prueba del 30 de diciembre a las 23:58 esa URL fue `choferes://oauth`. Convex Auth, al terminar Google, redirige a esa URL y le agrega `?code=`.

`openAuthSessionAsync` abre Chrome y espera exactamente ese `redirectTo`. Cuando Chrome llega a `choferes://oauth?code=...`, la sesión del navegador termina y la app lee el código.

Luego:

```162:162:apps/mobile/src/components/GoogleSignInButton.tsx
        await signIn("google", { code });
```

Ese segundo `signIn` canjea el código y abre la sesión.

La pantalla Inicio monta el botón así:

```122:125:apps/mobile/src/screens/SignInScreen.tsx
                <GoogleSignInButton
                  variant="figmaInicio"
                  label="Continuar con Google"
                  onError={(message) => setError(message)}
```

El `variant="figmaInicio"` solo cambia el aspecto del botón (alto 52, azul `#0959CC`). El `handlePress` es el mismo para todas las variantes.

---

## 3. Qué se usaba antes, cuando funcionaba

En el commit `3d53b83` el botón ya tenía:

- `getRedirectTo()` → `Linking.createURL("oauth")`
- `signIn("google", { redirectTo })`
- `WebBrowser.openAuthSessionAsync(redirect, redirectTo)`
- `parseOAuthReturnUrl` para leer `code`
- `signIn("google", { code })`

Eso es el mismo `handlePress` que hay hoy.

En ese commit **no existían**:

- la ruta `/oauth-app-return`
- la tabla `oauthHandoffs`
- `googleOAuthRedirect.ts`
- `oauthPendingNonce.ts`
- `oauthAppReturnHttp.ts`

`packages/backend/convex/http.ts` en `3d53b83` solo registraba Auth y el webhook de Mercado Pago.

`packages/backend/convex/auth.ts` en `3d53b83` aceptaba como retorno:

- `http://localhost:`
- `https://localhost:`
- `choferes://`
- `exp://`
- `exp+choferes://`

No aceptaba `exps://` ni `/oauth-app-return`. Con el retorno `choferes://oauth` eso alcanzaba.

---

## 4. Qué se rompió

Durante las correcciones de diseño de Inicio, Setup y Onboard se tocó el retorno de Google.

El botón dejó de pasar `choferes://oauth` a Convex. Pasó a pasar una URL HTTPS armada por `googleOAuthRedirect.ts`:

```10:16:apps/mobile/src/lib/googleOAuthRedirect.ts
export function googleOAuthRedirectTo(
  appReturnUrl: string,
  cloudUrl: string,
  nonce: string,
): string {
  const site = convexSiteUrl(cloudUrl);
  return `${site}/oauth-app-return?target=${encodeURIComponent(appReturnUrl)}&nonce=${encodeURIComponent(nonce)}`;
}
```

Convex, al terminar Google, ya no volvía a la app. Volvía a:

```text
https://lovable-kudu-343.convex.site/oauth-app-return?target=choferes%3A%2F%2Foauth&nonce=...&code=...
```

Esa ruta está en `packages/backend/convex/oauthAppReturnHttp.ts`:

1. Lee `code`, `target` y `nonce`.
2. Guarda el código en la tabla `oauthHandoffs`.
3. Devuelve HTML con el cuerpo vacío.

```23:32:packages/backend/convex/oauthAppReturnHttp.ts
  const code = url.searchParams.get("code")?.trim() ?? "";
  const target = url.searchParams.get("target")?.trim() ?? "";
  const nonce = url.searchParams.get("nonce")?.trim() ?? "";
  // ...
  await ctx.runMutation(internal.oauthHandoff.save, { nonce, code });

  return new Response(oauthAppReturnHtml(appendCode(target, code)), {
```

El HTML intenta reabrir la app:

```24:28:packages/backend/convex/oauthAppReturnHtml.ts
export function oauthAppReturnHtml(target: string): string {
  const href = escapeHtmlAttr(target);
  const jsTarget = JSON.stringify(target);
  const intent = androidExpoGoIntent(target);
  const jsIntent = JSON.stringify(intent);
```

El cuerpo es `<body></body>`. Por eso Chrome muestra una página en blanco.

`androidExpoGoIntent` solo arma un intent de Android si el esquema es `exp` o `exps`. Si `target` es `choferes://oauth`, devuelve `null`. Chrome se queda en la página HTTPS. La app no recibe el código. El login no termina.

Eso es lo que se vio el 30 de diciembre a las 23:58, con este enlace:

```text
https://lovable-kudu-343.convex.site/oauth-app-return?target=choferes%3A%2F%2Foauth&nonce=nmyb3fi4noz22vbbdraxk081bbsj9&code=31077910
```

Google y Convex **sí** habían emitido el código `31077910`. El fallo fue el desvío a `/oauth-app-return`, no la cuenta de Google ni la tabla `users`.

Antes de esa página en blanco hubo otra pantalla intermedia, «Volviendo a Hercom / Abrir Hercom». Tampoco está en Figma y tampoco cerraba el login.

---

## 5. Por qué `/oauth-app-return` sigue publicada

Porque sigue en el código del backend y ese backend está en Convex producción (`lovable-kudu-343`).

`packages/backend/convex/http.ts` todavía registra la ruta:

```11:15:packages/backend/convex/http.ts
http.route({
  path: "/oauth-app-return",
  method: "GET",
  handler: oauthAppReturn,
});
```

`auth.ts` todavía acepta esa URL como retorno permitido:

```54:54:packages/backend/convex/auth.ts
        redirectTo.startsWith("https://lovable-kudu-343.convex.site/oauth-app-return") ||
```

El botón actual **no llama** a `googleOAuthRedirectTo`. Ningún archivo de `apps/mobile/src` importa `googleOAuthRedirect.ts`, `oauthPendingNonce.ts` ni `convexAuthVerifierStorage.ts`, salvo el test de `googleOAuthRedirect`.

Si alguien abre `/oauth-app-return` a mano, Convex responde. El botón de Inicio, con el código actual, no debería mandar ahí.

Quitar la ruta exige un cambio de backend y un deploy a Convex. Eso no se hizo al restaurar el botón.

---

## 6. Flujo actual, archivo por archivo

### 6.1 App, antes de tener sesión

| Paso | Archivo | Qué hace |
| --- | --- | --- |
| 1 | `apps/mobile/App.tsx` | `ConvexAuthProvider` guarda tokens en SecureStore. Si no hay sesión, muestra `Unauthenticated`. |
| 2 | `apps/mobile/src/components/UnauthenticatedFlow.tsx` | Muestra `SignInScreen`. |
| 3 | `apps/mobile/src/screens/SignInScreen.tsx` | Pantalla Inicio. Botón Google y «Continuar con Correo». |
| 4 | `apps/mobile/src/components/GoogleSignInButton.tsx` | Arranca OAuth, abre Chrome, espera `choferes://oauth?code=`. |
| 5 | `apps/mobile/src/lib/oauthReturnUrl.ts` | Extrae `code` o `error` de la URL de vuelta. |

`parseOAuthReturnUrl` acepta el código en query o en hash. El test cubre `choferes://oauth?code=abc123`.

### 6.2 Convex, durante Google

| Paso | Archivo / pieza | Qué hace |
| --- | --- | --- |
| 1 | `@convex-dev/auth` (`auth:signIn`) | Crea una fila en `authVerifiers` (PKCE). |
| 2 | `packages/backend/convex/http.ts` | Expone `/api/auth/signin/google` y `/api/auth/callback/google`. |
| 3 | Google | La persona elige la cuenta. Google vuelve a Convex. |
| 4 | `packages/backend/convex/auth.ts` | Proveedor Google. Llama a `googleUserProfile` y `ensureAuthUser`. |
| 5 | `packages/backend/convex/lib/googleUserProfile.ts` | Lee de Google `sub`, `name`, `email`, `picture`. Omite `null`. |
| 6 | `packages/backend/convex/lib/ensureAuthUser.ts` | Busca o crea la fila en `users`. |
| 7 | Convex Auth (`userOAuth`) | Vincula `authAccounts` y crea el código en `authVerificationCodes`. |
| 8 | `auth.ts` callback `redirect` | Solo deja volver a URLs de la lista (`choferes://`, `exp://`, `exps://`, localhost, y todavía `/oauth-app-return`). |

`googleUserProfile` entrega:

| Campo que sale | Campo de Google |
| --- | --- |
| `id` | `sub` (id estable de la cuenta Google) |
| `role` | siempre `"client"` en este mapeo |
| `name` | `name`, si viene |
| `email` | `email`, si viene |
| `image` | `picture`, si viene |

`ensureAuthUser` escribe en `users`:

| Campo | Origen |
| --- | --- |
| `email` | correo de Google, en minúsculas |
| `name` | nombre de Google |
| `image` | foto de Google |
| `phone` | Google no lo manda; queda vacío |
| `emailVerificationTime` | se escribe si el correo quedó verificado |
| `role` | `"client"` si la fila es nueva |

Si ya existe `users` con ese correo, parchea esos campos y reutiliza la fila. No pisa `firstName` ni `firstLastName`.

Convex Auth, al vincular Google, escribe en `authAccounts`:

| Campo | Valor en Google |
| --- | --- |
| `userId` | id de `users` |
| `provider` | `"google"` |
| `providerAccountId` | `sub` de Google |
| `emailVerified` | el correo, si Google lo da por verificado |
| `secret` | no se usa en Google |

Luego crea `authVerificationCodes`:

| Campo | Uso |
| --- | --- |
| `accountId` | fila de `authAccounts` |
| `provider` | `"google"` |
| `code` | hash SHA-256 del código de 8 dígitos |
| `expirationTime` | caduca a los 2 minutos |
| `verifier` | id del verificador PKCE |

El código en claro viaja en la URL de retorno. En la base queda hasheado.

### 6.3 App, al volver de Chrome

1. `openAuthSessionAsync` entrega la URL `choferes://oauth?code=...`.
2. `parseOAuthReturnUrl` saca el `code`.
3. `signIn("google", { code })` llama a Convex Auth.
4. Convex Auth busca `authVerificationCodes` por el hash del código, comprueba `verifier` y caducidad, borra el código.
5. Crea `authSessions` (`userId`, `expirationTime`) y `authRefreshTokens` (`sessionId`, `expirationTime`, `firstUsedTime`, `parentRefreshTokenId`).
6. La app guarda el JWT y el refresh en SecureStore, vía `ConvexAuthProvider`.

### 6.4 App, después de tener sesión

| Archivo | Qué hace |
| --- | --- |
| `apps/mobile/src/components/AuthSessionGuard.tsx` | Si hay token y `users.getMe` devuelve `null`, cierra sesión. |
| `packages/backend/convex/users.ts` `getMe` | Lee la persona de la sesión. |
| `packages/backend/convex/lib/auth.ts` `getCurrentUser` | Pasa de la sesión JWT a la fila `users`. |
| `apps/mobile/src/components/AuthenticatedClientGate.tsx` | Orden: Onboard → Setup → Permisos → Home. |
| `apps/mobile/src/lib/clientSignInFlow.ts` | Setup completo si hay `users.firstName` y `users.firstLastName`. Admin y superadmin se saltan Setup. |

`getMe` también puede completar `dni`, `firstName`, `firstLastName` y `secondLastName` desde `driverApplications`. Eso ya no es el login con Google; ocurre después, al leer el perfil.

---

## 7. Tablas y campos del login con Google

Las tablas `auth*` las declara `@convex-dev/auth` (`authTables` en `schema.ts`). `users` la redefine Hercom.

### `authVerifiers`

Intento OAuth. Se crea al pulsar Google. Se borra cuando Google vuelve.

| Campo | Qué es |
| --- | --- |
| `sessionId` | Sesión previa, si ya había una. |
| `signature` | Firma del intento. |

### `users`

| Campo | ¿Lo escribe Google? |
| --- | --- |
| `email` | sí |
| `name` | sí, si Google lo manda |
| `image` | sí, si Google manda foto |
| `emailVerificationTime` | sí, si el correo quedó verificado |
| `role` | sí, `"client"` en alta nueva |
| `phone` | no |
| `firstName`, `firstLastName` | no; los pide Setup después |
| `dni`, `selfieStorageId` | no |

Índice usado en el login: `email`.

### `authAccounts`

| Campo | Qué es en Google |
| --- | --- |
| `userId` | Persona dueña |
| `provider` | `"google"` |
| `providerAccountId` | `sub` de Google |
| `emailVerified` | correo verificado |
| `secret` | vacío |
| `phoneVerified` | no interviene |

Índice de búsqueda: `providerAndAccountId` (`provider`, `providerAccountId`).

### `authVerificationCodes`

| Campo | Qué es |
| --- | --- |
| `accountId` | cuenta Google vinculada |
| `provider` | `"google"` |
| `code` | hash del código de 8 dígitos |
| `expirationTime` | caducidad |
| `verifier` | verificador PKCE |

### `authSessions`

| Campo | Qué es |
| --- | --- |
| `userId` | persona que entró |
| `expirationTime` | fin de la sesión |

### `authRefreshTokens`

| Campo | Qué es |
| --- | --- |
| `sessionId` | sesión que renueva |
| `expirationTime` | caducidad |
| `firstUsedTime` | primera vez que se usó |
| `parentRefreshTokenId` | token anterior, si hubo rotación |

### `oauthHandoffs`

Tabla propia de Hercom, agregada para el rebote. El botón actual **no la consulta**.

| Campo | Qué es |
| --- | --- |
| `nonce` | identificador del intento, índice `by_nonce` |
| `code` | código de 8 dígitos en claro |
| `expirationTime` | caduca a los 5 minutos |

`docs/1 DICCIONARIO DATOS.md` todavía dice 33 tablas y no lista `oauthHandoffs`. El esquema sí la tiene.

### Lo que el login con Google no usa

- `authRateLimits`: freno de OTP y contraseña.
- `drivers`, `services`: después de entrar.

### En el teléfono, no en tablas

| Dónde | Qué guarda |
| --- | --- |
| SecureStore, vía `ConvexAuthProvider` | JWT y refresh de Convex Auth |
| SecureStore `hercom.clientOnboardingSeen.figma2` | si ya vio el onboard nuevo |
| SecureStore `hercom.clientPermissionsIntroDone` | si ya pasó Permisos |

`hercom.oauth.pendingNonce` y `__convexAuthOAuthVerifier_…` pertenecen al flujo del rebote. El botón actual no los escribe.

---

## 8. Archivos que quedaron del rebote y hoy no usa el botón

Siguen en el repo. El login actual no los llama.

| Archivo | Para qué se creó |
| --- | --- |
| `apps/mobile/src/lib/googleOAuthRedirect.ts` | Armar la URL HTTPS de `/oauth-app-return`. |
| `apps/mobile/src/lib/googleOAuthRedirect.test.ts` | Test de esa URL. |
| `apps/mobile/src/lib/oauthPendingNonce.ts` | Guardar el `nonce` en el teléfono. |
| `apps/mobile/src/lib/convexAuthVerifierStorage.ts` | Leer y restaurar el verificador PKCE. |
| `packages/backend/convex/oauthAppReturnHttp.ts` | Recibir `code`, `target`, `nonce`. |
| `packages/backend/convex/oauthAppReturnHtml.ts` | HTML vacío que intenta reabrir la app. |
| `packages/backend/convex/oauthAppReturnHtml.test.ts` | Test de ese HTML. |
| `packages/backend/convex/oauthHandoff.ts` | Guardar y leer `oauthHandoffs`. |
| `packages/backend/convex/schema.ts` (`oauthHandoffs`) | Tabla del puente. |
| `packages/backend/convex/http.ts` | Ruta `/oauth-app-return`. |
| `packages/backend/convex/auth.ts` | Sigue aceptando esa URL y también `exps://`. |

`exps://` se agregó porque el túnel de Expo Go en SDK 58 puede devolver ese esquema. El retorno que se vio en el teléfono el 30 de diciembre fue `choferes://oauth`, no `exps://`.

---

## 9. Cronología del 30 y 31 de diciembre de 2026

| Hora | Qué ocurrió |
| --- | --- |
| 21:22 | Commit `3d53b83`: SDK 58. Login con retorno directo. |
| 21:36 | Se entra a Expo Go. |
| 21:41 en adelante | Trabajo de diseño: Setup, Onboard, Inicio. El login todavía entraba. |
| 22:19 | El login empieza a fallar. |
| 22:20 | Error «No se pudo completar la autorización con Google». |
| 22:32 | Inicio ya se ve como Figma. Google sigue sin entrar. |
| 22:50 | Aparece la pantalla «Volviendo a Hercom». No está en Figma. |
| 23:00 | El login vuelve a entrar. Setup se da por bueno. |
| 23:17 | Otra vez pantalla en blanco al pulsar Google. |
| 23:35 | Aparecen las cuentas; al elegir una, blanco. |
| 23:58 | Enlace real: `/oauth-app-return?target=choferes://oauth&code=31077910`. Google había terminado. Chrome no volvió a la app. |
| 00:00 | Se restaura en el botón el retorno directo de `3d53b83`. El diseño Figma del botón se deja. |
| 00:03 | Nuevo intento. Convex arranca Google. El teléfono se apaga antes del callback. |
| 00:06 | Commit y push `383ec32`. |

El círculo fue este: se pedía diseño; se tocó el retorno de Google; el login que ya funcionaba dejó de entrar; se agregó un rebote HTTPS; el rebote dejó Chrome en blanco; se volvió al retorno directo.

---

## 10. Cómo comprobar el login

1. Abrir Expo Go, no el icono Hercom instalado.
2. Pulsar **Continuar con Google** y elegir la cuenta.
3. El resultado correcto: Chrome se cierra y la app sigue (Onboard, Setup o Home).
4. El resultado del fallo: Chrome se queda en `kudu-343.convex.site` con la página en blanco.

Si ocurre el blanco, el teléfono está usando el botón viejo, el que llama a `/oauth-app-return`.

Logs de Convex que indican un login completo:

1. `auth:store` tipo `verifier`
2. `auth:signIn`
3. `auth:store` tipo `userOAuth`
4. `GET /api/auth/callback/google`
5. `auth:store` tipo `verifyCodeAndSignIn` (canje del código)
6. `users:getMe`

Si aparece `GET /oauth-app-return` y `oauthHandoff:save`, ese intento usó el rebote.

---

## 11. Documentos relacionados

| Documento | Qué cubre | Qué no cubre |
| --- | --- | --- |
| `docs/flujo-inicio-de-sesion.md` | Orden de pantallas Figma: Splash, Inicio, Correo, OTP, Onboard, Setup, Permisos. | El retorno OAuth ni las tablas. |
| `docs/1 DICCIONARIO DATOS.md` | Tablas y campos. | `oauthHandoffs`. Dice que `authVerifiers` casi no se usa; el login con Google sí la usa. |
| `docs/2 INVENTARIO DE CODIGO.md` | Lista de archivos. | El rebote ni la restauración del retorno directo. |
| `docs/3 INVENTARIO DE VISTAS.md` | M-00 Login y M-00b botón Google. | El detalle de OAuth. |
