/** Código OAuth en query o hash; errores de Google/Convex en query o hash. */
export function parseOAuthReturnUrl(url: string): {
  code: string | null;
  errorMessage: string | null;
} {
  const fromRegex = codeFromRawUrl(url);
  try {
    const parsed = new URL(url);
    const queryCode = parsed.searchParams.get("code");
    if (queryCode !== null && queryCode !== "") {
      return { code: queryCode, errorMessage: null };
    }

    const queryError = parsed.searchParams.get("error");
    if (queryError !== null) {
      return {
        code: null,
        errorMessage: parsed.searchParams.get("error_description") ?? queryError,
      };
    }

    const hash = parsed.hash.startsWith("#") ? parsed.hash.slice(1) : parsed.hash;
    if (hash !== "") {
      const hashParams = new URLSearchParams(hash);
      const hashCode = hashParams.get("code");
      if (hashCode !== null && hashCode !== "") {
        return { code: hashCode, errorMessage: null };
      }
      const hashError = hashParams.get("error");
      if (hashError !== null) {
        return {
          code: null,
          errorMessage: hashParams.get("error_description") ?? hashError,
        };
      }
    }
  } catch {
    if (fromRegex !== null) {
      return { code: fromRegex, errorMessage: null };
    }
    return { code: null, errorMessage: null };
  }

  if (fromRegex !== null) {
    return { code: fromRegex, errorMessage: null };
  }
  return { code: null, errorMessage: null };
}

function codeFromRawUrl(url: string): string | null {
  const match = url.match(/[?&#]code=([^&#]+)/);
  const raw = match?.[1];
  if (raw === undefined || raw === "") {
    return null;
  }
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}
