import { useState } from "react";
import {
  ActivityIndicator,
  Image,
  Platform,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from "react-native";
import * as Linking from "expo-linking";
import * as WebBrowser from "expo-web-browser";
import { useAuthActions } from "@convex-dev/auth/react";
import {
  HERCOM_COLORS,
  LIGHT_COLORS,
  MOBILITY,
  POPPINS,
} from "../constants/theme";
import { reportAppError } from "../lib/appErrorReporter";
import { parseOAuthReturnUrl } from "../lib/oauthReturnUrl";

WebBrowser.maybeCompleteAuthSession();

type GoogleSignInButtonProps = {
  disabled?: boolean;
  label?: string;
  onError?: (message: string) => void;
  /** `welcome` = pill blanca. `splash` = CTA azul de la tarjeta de login. `splashSecondary` = Google bajo el correo. `figmaInicio` = botón 52 del frame Inicio. `consumer` = CTA azul. */
  variant?:
    | "light"
    | "tactical"
    | "ops"
    | "consumer"
    | "loginPill"
    | "welcome"
    | "splash"
    | "splashSecondary"
    | "figmaInicio";
};

function getRedirectTo(): string {
  // Host explícito: `choferes://?code=` pierde el query en Chrome Custom Tabs.
  return Linking.createURL("oauth");
}

function waitForOAuthCode(timeoutMs: number): {
  promise: Promise<string | null>;
  cancel: () => void;
} {
  let subscription: { remove: () => void } | null = null;
  let timer: ReturnType<typeof setTimeout> | null = null;
  const promise = new Promise<string | null>((resolve) => {
    const finish = (code: string | null) => {
      if (timer !== null) {
        clearTimeout(timer);
      }
      subscription?.remove();
      resolve(code);
    };
    subscription = Linking.addEventListener("url", ({ url }) => {
      const { code } = parseOAuthReturnUrl(url);
      if (code !== null) {
        finish(code);
      }
    });
    timer = setTimeout(() => finish(null), timeoutMs);
  });
  return {
    promise,
    cancel: () => {
      if (timer !== null) {
        clearTimeout(timer);
      }
      subscription?.remove();
    },
  };
}

/** Marca Google (cuatro colores) en un cuadrado pequeño. */
function GoogleGlyph({ compact = false }: { compact?: boolean }) {
  return (
    <View
      className={
        compact
          ? "h-6 w-6 overflow-hidden rounded-xl bg-white"
          : "mr-3 h-6 w-6 overflow-hidden rounded-full bg-white"
      }
    >
      <View className="flex-1 flex-row flex-wrap">
        <View className="h-3 w-3 bg-[#EA4335]" />
        <View className="h-3 w-3 bg-[#FBBC05]" />
        <View className="h-3 w-3 bg-[#34A853]" />
        <View className="h-3 w-3 bg-[#4285F4]" />
      </View>
      <View className="absolute inset-0 items-center justify-center">
        <Text className="text-[13px] font-bold text-slate-800">G</Text>
      </View>
    </View>
  );
}

/** OAuth con Google en React Native (abre navegador in-app y completa el código). */
export function GoogleSignInButton({
  disabled = false,
  label = "Continuar con Google",
  onError,
  variant = "light",
}: GoogleSignInButtonProps) {
  const { signIn } = useAuthActions();
  const { width } = useWindowDimensions();
  const [submitting, setSubmitting] = useState(false);
  const inicio = (n: number) => (n / 390) * width;

  async function handlePress() {
    if (disabled || submitting) {
      return;
    }
    setSubmitting(true);
    try {
      const redirectTo = getRedirectTo();
      const { redirect } = await signIn("google", { redirectTo });

      if (Platform.OS === "web") {
        return;
      }

      if (redirect === undefined) {
        onError?.("No se pudo iniciar el flujo con Google.");
        return;
      }

      const pendingCode = waitForOAuthCode(2500);
      const browserResult = await WebBrowser.openAuthSessionAsync(
        redirect.toString(),
        redirectTo,
      );

      if (browserResult.type === "success") {
        const { code: urlCode, errorMessage } = parseOAuthReturnUrl(browserResult.url);
        if (errorMessage !== null) {
          pendingCode.cancel();
          onError?.(errorMessage);
          return;
        }
        if (urlCode !== null) {
          pendingCode.cancel();
        }
        const code = urlCode ?? (await pendingCode.promise);
        if (code === null) {
          const returned = browserResult.url.split("?")[0] ?? browserResult.url;
          void reportAppError({
            kind: "js_error",
            message: "Google volvió sin código de autorización.",
            extra: returned,
          });
          onError?.(
            "No se pudo completar el acceso con Google. Intenta de nuevo.",
          );
          return;
        }
        await signIn("google", { code });
        return;
      }
      pendingCode.cancel();

      if (browserResult.type !== "cancel") {
        onError?.("No se pudo completar la autorización con Google.");
      }
    } catch {
      onError?.("No se pudo iniciar sesión con Google.");
    } finally {
      setSubmitting(false);
    }
  }

  if (variant === "welcome") {
    return (
      <TouchableOpacity
        onPress={() => void handlePress()}
        disabled={disabled || submitting}
        activeOpacity={0.85}
        className="h-14 flex-row items-center justify-center disabled:opacity-60"
        style={{
          backgroundColor: "#FFFFFF",
          borderRadius: 999,
          borderWidth: 1,
          borderColor: "#E6E8EC",
        }}
      >
        {submitting ? (
          <ActivityIndicator color={HERCOM_COLORS.primary} />
        ) : (
          <>
            <GoogleGlyph />
            <Text
              style={{
                fontFamily: POPPINS.medium,
                fontSize: 16,
                color: "#1F2937",
              }}
            >
              {label}
            </Text>
          </>
        )}
      </TouchableOpacity>
    );
  }

  if (variant === "figmaInicio") {
    return (
      <TouchableOpacity
        onPress={() => void handlePress()}
        disabled={disabled || submitting}
        activeOpacity={0.85}
        accessibilityRole="button"
        accessibilityLabel={label}
        style={{
          height: inicio(52),
          borderRadius: inicio(16),
          backgroundColor: "#0959CC",
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
          gap: inicio(12),
          opacity: disabled || submitting ? 0.6 : 1,
        }}
      >
        {submitting ? (
          <ActivityIndicator color="#FFFFFF" />
        ) : (
          <>
            <Image
              source={require("../../assets/images/auth/inicio/google-glyph.png")}
              style={{ width: inicio(24), height: inicio(24) }}
              resizeMode="contain"
              accessibilityIgnoresInvertColors
            />
            <Text
              style={{
                fontFamily: POPPINS.bold,
                fontSize: inicio(15),
                color: "#FFFFFF",
              }}
            >
              {label}
            </Text>
          </>
        )}
      </TouchableOpacity>
    );
  }

  if (variant === "splash" || variant === "splashSecondary") {
    const secondary = variant === "splashSecondary";
    return (
      <TouchableOpacity
        onPress={() => void handlePress()}
        disabled={disabled || submitting}
        activeOpacity={0.85}
        className="h-14 flex-row items-center justify-center disabled:opacity-60"
        style={{
          backgroundColor: secondary ? "#FFFFFF" : HERCOM_COLORS.primary,
          borderRadius: 16,
          borderWidth: secondary ? 1.5 : 0,
          borderColor: HERCOM_COLORS.primary,
        }}
      >
        {submitting ? (
          <ActivityIndicator color={secondary ? HERCOM_COLORS.primary : "#FFFFFF"} />
        ) : (
          <>
            <GoogleGlyph />
            <Text
              style={{
                fontFamily: POPPINS.bold,
                fontSize: 17,
                color: secondary ? HERCOM_COLORS.primary : "#FFFFFF",
              }}
            >
              {label}
            </Text>
          </>
        )}
      </TouchableOpacity>
    );
  }

  if (variant === "ops" || variant === "consumer" || variant === "loginPill") {
    const isConsumer = variant === "consumer";
    const isLoginPill = variant === "loginPill";
    return (
      <TouchableOpacity
        onPress={() => void handlePress()}
        disabled={disabled || submitting}
        activeOpacity={0.82}
        className="h-16 flex-row items-center justify-center disabled:opacity-60"
        style={{
          backgroundColor: HERCOM_COLORS.primary,
          borderRadius: isLoginPill ? 999 : isConsumer ? 16 : 8,
          shadowColor: HERCOM_COLORS.primary,
          shadowOpacity: isConsumer || isLoginPill ? 0.28 : 0,
          shadowRadius: isConsumer || isLoginPill ? 12 : 0,
          shadowOffset: { width: 0, height: 4 },
          elevation: isConsumer || isLoginPill ? 4 : 0,
        }}
      >
        {submitting ? (
          <ActivityIndicator color="#FFFFFF" />
        ) : (
          <>
            <GoogleGlyph />
            <Text
              style={{
                fontFamily: POPPINS.bold,
                fontSize: isLoginPill ? 17 : isConsumer ? 18 : 16,
                color: "#FFFFFF",
                letterSpacing: isLoginPill ? 0.6 : 0,
                textTransform: isLoginPill ? "uppercase" : "none",
              }}
            >
              {label}
            </Text>
          </>
        )}
      </TouchableOpacity>
    );
  }

  if (variant === "tactical") {
    return (
      <TouchableOpacity
        onPress={() => void handlePress()}
        disabled={disabled || submitting}
        activeOpacity={0.75}
        className="h-14 flex-row items-center justify-center disabled:opacity-60"
        style={{
          backgroundColor: LIGHT_COLORS.surfaceSunken,
          borderRadius: MOBILITY.radius.control,
          borderWidth: 1,
          borderColor: HERCOM_COLORS.border,
        }}
      >
        {submitting ? (
          <ActivityIndicator color={LIGHT_COLORS.accent} />
        ) : (
          <>
            <GoogleGlyph />
            <Text
              style={{
                fontFamily: POPPINS.semibold,
                fontSize: 15,
                color: LIGHT_COLORS.text,
              }}
            >
              {label}
            </Text>
          </>
        )}
      </TouchableOpacity>
    );
  }

  return (
    <TouchableOpacity
      onPress={() => void handlePress()}
      disabled={disabled || submitting}
      activeOpacity={0.85}
      className="h-14 flex-row items-center justify-center rounded-2xl border border-slate-200 bg-white disabled:opacity-60"
      style={{
        shadowColor: "#0F172A",
        shadowOpacity: 0.08,
        shadowRadius: 8,
        shadowOffset: { width: 0, height: 2 },
        elevation: 2,
      }}
    >
      {submitting ? (
        <ActivityIndicator color="#0B70FE" />
      ) : (
        <>
          <GoogleGlyph />
          <Text className="text-base font-semibold text-slate-800">{label}</Text>
        </>
      )}
    </TouchableOpacity>
  );
}
