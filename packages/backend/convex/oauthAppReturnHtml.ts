function escapeHtmlAttr(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;");
}

/** Intent de Android para reabrir Expo Go; Chrome no siempre abre `exps://`. */
export function androidExpoGoIntent(target: string): string | null {
  try {
    const url = new URL(target);
    const scheme = url.protocol.replace(":", "");
    if (scheme !== "exp" && scheme !== "exps") {
      return null;
    }
    const path = `${url.host}${url.pathname}${url.search}`;
    return `intent://${path}#Intent;scheme=${scheme};package=host.exp.exponent;action=android.intent.action.VIEW;category=android.intent.category.BROWSABLE;end`;
  } catch {
    return null;
  }
}

/** HTML mínimo: reabre Expo Go, sin pantalla intermedia. */
export function oauthAppReturnHtml(target: string): string {
  const href = escapeHtmlAttr(target);
  const jsTarget = JSON.stringify(target);
  const intent = androidExpoGoIntent(target);
  const jsIntent = JSON.stringify(intent);
  return `<!DOCTYPE html><html><head><meta charset="utf-8" /><meta name="viewport" content="width=device-width, initial-scale=1" /><meta http-equiv="refresh" content="0;url=${href}" /><title></title><script>
(function () {
  var target = ${jsTarget};
  var intent = ${jsIntent};
  function go() {
    try {
      if (intent && /Android/i.test(navigator.userAgent)) {
        location.replace(intent);
        return;
      }
    } catch (e) {}
    try { location.replace(target); } catch (e) {}
  }
  go();
  setTimeout(go, 300);
})();
</script></head><body></body></html>`;
}
