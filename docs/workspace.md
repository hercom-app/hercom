# Comandos del workspace (Hercom)

Rutas base:

- Repo: `c:\hercom`
- Mobile + OTA: `c:\hercom\apps\mobile`
- HTML para Figma: `c:\hercom\apps\design-html`
- Convex prod: `c:\hercom\packages\backend`

En PowerShell no uses `&&`; encadena con `;` y revisa `$LASTEXITCODE` si hace falta.

---

## Guardar en Git y subir

### 1. Ver qué cambió (antes de commit)

```powershell
cd c:\hercom
git status
git diff --stat
git log -5 --oneline
```

### 2. Commit (solo lo que tocaste para la app/backend)

Añade archivos concretos. **No** incluyas borrados de docs Mercado Pago / `docs/flujo otros` ni `packages/backend/convex/_generated/api.d.ts` si solo cambió el salto de línea.

```powershell
cd c:\hercom
git add apps/mobile/src/...   # rutas reales de tu cambio
git add docs/mobility-design-system.md   # si aplica
git commit -m @"
fix(mobile): descripcion corta del cambio
"@
```

### 3. Push

```powershell
cd c:\hercom
git push origin main
```

### Flujo típico cuando pides «comit push eas update»

```powershell
cd c:\hercom
git add <archivos del cambio>
git commit -m @"
fix(mobile): mensaje
"@
git push origin main
cd c:\hercom\apps\mobile
npx eas-cli@16.28.0 update --channel production --non-interactive --message "Mismo mensaje corto que el commit"
```

---

## EAS Update (producción, OTA)

Siempre desde `apps\mobile`. Runtime **1.1.0**, canal **production**.

```powershell
cd c:\hercom\apps\mobile
npx eas-cli@16.28.0 update --channel production --non-interactive --message "Descripcion del cambio"
```

Después del publish, en el chat: **group id** + enlace del dashboard. La persona **cierra y vuelve a abrir** la app.

Plantilla del enlace:

`https://expo.dev/accounts/hercom-worker/projects/choferes-reemplazo-driver/updates/<UPDATE_GROUP_ID>`

**No** monitorear el export en bucle: un solo `eas update`; si falla, se repite. Builds EAS largas: `--no-wait`, no `build:view` en loop.

Opcional (acelera el paso de fingerprints si molesta):

```powershell
$env:EAS_SKIP_AUTO_FINGERPRINT='1'
```

---

## Convex producción (solo si cambió backend)

```powershell
cd c:\hercom\packages\backend
$env:CONVEX_DEPLOYMENT='prod:lovable-kudu-343'
npx convex deploy --yes
```

Dashboard: https://dashboard.convex.dev/t/hercom-app/hercom/lovable-kudu-343

**No** dejar `npx convex logs` corriendo; una lectura y cerrar el proceso.

---

## HTML para Figma

Vistas estáticas 390×844. No es Expo web.

```powershell
cd c:\hercom
pnpm --filter @proyecto/design-html start
```

Abre http://localhost:4173. Para importar una pantalla: `...#solo` y el plugin html.to.design. Comparación: `/compare/`. Proto inversores: `/proto/`.

---

## Convenciones del repo

- Rama: `main` → `origin` (GitHub `hercom-app/hercom`).
- Mensajes de commit: estilo `fix(mobile): ...` / `fix(backend): ...`.
- OTA con árbol sucio por docs borrados locales: el commit en Expo puede mostrar `*`; el bundle mobile no incluye esos docs si no van en el commit.