import * as Sentry from "@sentry/react-native";

const dsn = process.env.EXPO_PUBLIC_SENTRY_DSN?.trim() ?? "";

/**
 * El módulo nativo solo existe en un binario compilado con este SDK.
 * Un EAS Update sobre el APK actual no puede cargar Sentry: hay que instalar un build nuevo.
 * Sin DSN, init no corre y la app sigue igual.
 */
if (dsn !== "") {
  Sentry.init({
    dsn,
    enabled: !__DEV__,
    sendDefaultPii: false,
    attachStacktrace: true,
    enableNative: true,
    enableNativeCrashHandling: true,
    tracesSampleRate: 0.05,
  });
}

export function isSentryEnabled(): boolean {
  return dsn !== "";
}
