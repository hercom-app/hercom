import "./global.css";
import { useCallback, useEffect, useRef } from "react";
import { Image, StyleSheet, Text, TextInput, View } from "react-native";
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
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
    PlusJakartaSans_800ExtraBold,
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

  /** Si Android mata la actividad al abrir la cámara, la foto queda guardada para la pantalla. */
  useEffect(() => {
    if (!fontsLoaded) {
      return;
    }
    void ensurePendingPhotoRecovered();
  }, [fontsLoaded]);

  /** Sin esto, al volver de la cámara la raíz queda en blanco mientras cargan las fuentes. */
  if (!fontsLoaded) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: HERCOM_COLORS.primary,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Image
          source={require("./assets/images/hercom-mark.png")}
          resizeMode="contain"
          style={{ width: 168, height: 142 }}
        />
      </View>
    );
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
      <StatusBar
        style={onBrandSplash ? "light" : "dark"}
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
