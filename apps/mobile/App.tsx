import "./global.css";
import { useCallback, useEffect, useRef } from "react";
import { StyleSheet, Text, TextInput, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import * as SplashScreen from "expo-splash-screen";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import {
  Authenticated,
  ConvexReactClient,
  Unauthenticated,
  useConvexAuth,
} from "convex/react";
import { ConvexAuthProvider } from "@convex-dev/auth/react";
import * as SecureStore from "expo-secure-store";
import {
  useFonts,
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
  PlusJakartaSans_800ExtraBold,
} from "@expo-google-fonts/plus-jakarta-sans";
import { AppErrorBoundary } from "./src/components/AppErrorBoundary";
import { AppErrorBridge } from "./src/components/AppErrorBridge";
import { BrandSplash } from "./src/components/BrandSplash";
import { AuthSessionGuard } from "./src/components/AuthSessionGuard";
import { LiveShareLinkListener } from "./src/components/LiveShareLinkListener";
import { WalletCheckoutReturnListener } from "./src/components/WalletCheckoutReturnListener";
import { NotificationBridge } from "./src/components/NotificationBridge";
import { TripCallProvider } from "./src/components/TripCallHost";
import { PendingRegistrationSubmit } from "./src/components/PendingRegistrationSubmit";
import { AppModeProvider } from "./src/contexts/AppModeContext";
import { ThemeProvider, useAppTheme } from "./src/contexts/ThemeContext";
import { UnauthenticatedFlow } from "./src/components/UnauthenticatedFlow";
import { AuthenticatedClientGate } from "./src/components/AuthenticatedClientGate";
import { HomeScreen } from "./src/screens/HomeScreen";
import { HERCOM_COLORS, POPPINS, TYPE } from "./src/constants/theme";
import { PhotoSourceHost } from "./src/components/PhotoSourceHost";
import { useConfirmExitOnBack } from "./src/hooks/useConfirmExitOnBack";
import { ensurePendingPhotoRecovered } from "./src/lib/pickProfilePhoto";
import { useEasUpdate } from "./src/hooks/useEasUpdate";
import { useAppBrandSplashOverlay } from "./src/hooks/useAppBrandSplashOverlay";
import { BRAND_SPLASH_BACKGROUND } from "./src/constants/brandSplash";
import * as Sentry from "@sentry/react-native";

SplashScreen.preventAutoHideAsync().catch(() => {});

const convexUrl = process.env.EXPO_PUBLIC_CONVEX_URL;
if (!convexUrl) {
  throw new Error("Falta EXPO_PUBLIC_CONVEX_URL en el archivo .env");
}

const convex = new ConvexReactClient(convexUrl, {
  unsavedChangesWarning: false,
});

const secureStorage = {
  getItem: SecureStore.getItemAsync,
  setItem: SecureStore.setItemAsync,
  removeItem: SecureStore.deleteItemAsync,
};

function applyTypeDefaults() {
  const textDefaults = Text as unknown as {
    defaultProps?: { style?: unknown };
  };
  const inputDefaults = TextInput as unknown as {
    defaultProps?: { style?: unknown };
  };
  textDefaults.defaultProps = {
    ...(textDefaults.defaultProps ?? {}),
    style: [
      { fontFamily: POPPINS.regular, fontSize: TYPE.body },
      textDefaults.defaultProps?.style,
    ],
  };
  inputDefaults.defaultProps = {
    ...(inputDefaults.defaultProps ?? {}),
    style: [
      { fontFamily: POPPINS.regular, fontSize: TYPE.bodyLg },
      inputDefaults.defaultProps?.style,
    ],
  };
}

function App() {
  useEasUpdate();
  const [fontsLoaded] = useFonts({
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
    PlusJakartaSans_800ExtraBold,
  });

  useEffect(() => {
    if (fontsLoaded) {
      applyTypeDefaults();
    }
  }, [fontsLoaded]);

  /** Si Android mata la actividad al abrir la cámara, la foto queda guardada para la pantalla. */
  useEffect(() => {
    if (!fontsLoaded) {
      return;
    }
    void ensurePendingPhotoRecovered();
  }, [fontsLoaded]);

  /**
   * Mientras cargan fuentes, solo el splash nativo (misma imagen).
   * Evita un segundo logo en JS que suele verse más grande y “crecer”.
   */
  if (!fontsLoaded) {
    return <View style={{ flex: 1, backgroundColor: BRAND_SPLASH_BACKGROUND }} />;
  }

  return (
    <AppErrorBoundary>
      <ThemeProvider>
        <ThemedApp />
      </ThemeProvider>
    </AppErrorBoundary>
  );
}

function ThemedApp() {
  const nativeSplashHidden = useRef(false);
  const hideNativeSplash = useCallback(() => {
    if (nativeSplashHidden.current) {
      return;
    }
    nativeSplashHidden.current = true;
    void SplashScreen.hideAsync();
  }, []);

  return (
    <ConvexAuthProvider client={convex} storage={secureStorage}>
      <SafeAreaProvider>
        <AppErrorBridge />
        <AuthBootShell onHideNativeSplash={hideNativeSplash} />
      </SafeAreaProvider>
    </ConvexAuthProvider>
  );
}

/**
 * Arranque: sesión Convex bajo el splash nativo; se oculta en un solo corte al listo.
 */
function AuthBootShell({
  onHideNativeSplash,
}: {
  onHideNativeSplash: () => void;
}) {
  const { isLoading, isAuthenticated } = useConvexAuth();
  const hadSessionRef = useRef(isAuthenticated);
  if (isAuthenticated) {
    hadSessionRef.current = true;
  }

  const authBootBlocking = isLoading && !hadSessionRef.current;

  useEffect(() => {
    if (!authBootBlocking) {
      onHideNativeSplash();
    }
  }, [authBootBlocking, onHideNativeSplash]);

  return (
    <View style={{ flex: 1 }}>
      <View
        style={{ flex: 1, opacity: authBootBlocking ? 0 : 1 }}
        pointerEvents={authBootBlocking ? "none" : "auto"}
      >
        <AuthChrome />
      </View>
    </View>
  );
}

function AuthChrome() {
  useConfirmExitOnBack();
  const { scheme, colors } = useAppTheme();
  const { isAuthenticated } = useConvexAuth();
  const showBrandSplashOverlay = useAppBrandSplashOverlay();
  const onBrandSplash = !isAuthenticated;
  const chrome = onBrandSplash ? HERCOM_COLORS.primary : colors.base;

  return (
    <SafeAreaView
      className="flex-1"
      style={{ backgroundColor: chrome }}
      edges={["left", "right"]}
    >
      <LiveShareLinkListener />
      <WalletCheckoutReturnListener />
      <Unauthenticated>
        <UnauthenticatedFlow />
      </Unauthenticated>
      <Authenticated>
        <AuthSessionGuard>
          <AuthenticatedClientGate>
            <PendingRegistrationSubmit>
              <AppModeProvider>
                <TripCallProvider>
                  <NotificationBridge />
                  <HomeScreen />
                </TripCallProvider>
              </AppModeProvider>
            </PendingRegistrationSubmit>
          </AuthenticatedClientGate>
        </AuthSessionGuard>
      </Authenticated>
      {showBrandSplashOverlay ? (
        <View style={splashOverlayStyle.overlay} pointerEvents="auto">
          <BrandSplash />
        </View>
      ) : null}
      <PhotoSourceHost />
      <StatusBar style={onBrandSplash ? "light" : "dark"} />
    </SafeAreaView>
  );
}

export default Sentry.wrap(App);

const splashOverlayStyle = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFill,
    zIndex: 100,
    backgroundColor: HERCOM_COLORS.primary,
  },
});