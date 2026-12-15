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
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
} from "@expo-google-fonts/inter";
import { AppErrorBoundary } from "./src/components/AppErrorBoundary";
import { AppErrorBridge } from "./src/components/AppErrorBridge";
import { BrandSplash } from "./src/components/BrandSplash";
import { AuthSessionGuard } from "./src/components/AuthSessionGuard";
import { LiveShareLinkListener } from "./src/components/LiveShareLinkListener";
import { WalletCheckoutReturnListener } from "./src/components/WalletCheckoutReturnListener";
import { NotificationBridge } from "./src/components/NotificationBridge";
import { PendingRegistrationSubmit } from "./src/components/PendingRegistrationSubmit";
import { AppModeProvider } from "./src/contexts/AppModeContext";
import { ThemeProvider, useAppTheme } from "./src/contexts/ThemeContext";
import { SignInScreen } from "./src/screens/SignInScreen";
import { HomeScreen } from "./src/screens/HomeScreen";
import { HERCOM_COLORS, POPPINS, TYPE } from "./src/constants/theme";
import { useConfirmExitOnBack } from "./src/hooks/useConfirmExitOnBack";
import { useEasUpdate } from "./src/hooks/useEasUpdate";
import { useAppBrandSplashOverlay } from "./src/hooks/useAppBrandSplashOverlay";
import { NativeBrandSplashPaintedContext } from "./src/lib/nativeBrandSplash";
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
  const nativeSplashHidden = useRef(false);
  const [fontsLoaded] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
  });

  const onBrandSplashPainted = useCallback(() => {
    if (!fontsLoaded || nativeSplashHidden.current) {
      return;
    }
    nativeSplashHidden.current = true;
    void SplashScreen.hideAsync();
  }, [fontsLoaded]);

  useEffect(() => {
    if (fontsLoaded) {
      applyTypeDefaults();
    }
  }, [fontsLoaded]);

  /** Mantiene el splash nativo hasta que Inter cargue y el JS pinte BrandSplash. */
  if (!fontsLoaded) {
    return null;
  }

  return (
    <AppErrorBoundary>
      <ThemeProvider>
        <ThemedApp onBrandSplashPainted={onBrandSplashPainted} />
      </ThemeProvider>
    </AppErrorBoundary>
  );
}

function ThemedApp({
  onBrandSplashPainted,
}: {
  onBrandSplashPainted: () => void;
}) {
  return (
    <NativeBrandSplashPaintedContext.Provider value={onBrandSplashPainted}>
      <ConvexAuthProvider client={convex} storage={secureStorage}>
        <SafeAreaProvider>
          <AppErrorBridge />
          <AuthChrome />
        </SafeAreaProvider>
      </ConvexAuthProvider>
    </NativeBrandSplashPaintedContext.Provider>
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
        <SignInScreen />
      </Unauthenticated>
      <Authenticated>
        <AuthSessionGuard>
          <PendingRegistrationSubmit>
            <AppModeProvider>
              <NotificationBridge />
              <HomeScreen />
            </AppModeProvider>
          </PendingRegistrationSubmit>
        </AuthSessionGuard>
      </Authenticated>
      {showBrandSplashOverlay ? (
        <View style={splashOverlayStyle.overlay} pointerEvents="auto">
          <BrandSplash />
        </View>
      ) : null}
      <StatusBar
        style={onBrandSplash || scheme === "dark" ? "light" : "dark"}
      />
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
