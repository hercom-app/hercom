# HTML de las vistas Hercom

Carpeta estática para pasar la UI de la app a Figma. No es la app en Expo web: cada pantalla es HTML + CSS a 390×844, con los textos y tokens reales (`MOBILITY` / `HERCOM_COLORS`).

La app móvil no se toca. Cuando cambie una vista en `apps/mobile`, se actualiza el HTML de esa vista.

## Levantar

Desde la raíz del repo:

```powershell
pnpm --filter @proyecto/design-html start
```

Abre http://localhost:4173

## Pasar a Figma

1. Abre una vista, por ejemplo http://localhost:4173/screens/m-c10-home.html?solo=1
2. En Figma: plugin **html.to.design** → importar desde URL (`?solo=1` o `#solo`).
3. Repite vista por vista. El marco ya mide 390×844.

Para comparar con el molde Mobility AI, usa `compare/`. Columna A = hoy, B = captura del kit, C = objetivo en `target/`. El hilo comercial está en `proto/`.

## Palabra de producto

En textos visibles: **remplazo**, con una e.
