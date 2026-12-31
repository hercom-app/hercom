import { useCallback, useEffect, useState, type ReactNode } from "react";
import { ActivityIndicator, View } from "react-native";
import { useQuery } from "convex/react";
import { useAuthActions } from "@convex-dev/auth/react";
import { api } from "@proyecto/backend";
import type { Doc } from "@proyecto/backend/dataModel";
import { ClientOnboardingScreen } from "../screens/auth/ClientOnboardingScreen";
import { ClientLocationDisabledScreen } from "../screens/auth/ClientLocationDisabledScreen";
import { ClientPermissionsScreen } from "../screens/auth/ClientPermissionsScreen";
import { ClientSetupScreen } from "../screens/auth/ClientSetupScreen";
import { HERCOM_COLORS } from "../constants/theme";
import {
  hasCompletedClientPermissionsIntro,
  hasSeenClientOnboarding,
  isClientBasicSetupComplete,
  markClientOnboardingSeen,
  markClientPermissionsIntroDone,
} from "../lib/clientSignInFlow";

type PostAuthPhase =
  | "loading"
  | "onboarding"
  | "setup"
  | "permissions"
  | "location-denied"
  | "ready";

function shouldShowPostLoginOnboarding(me: Doc<"users">): boolean {
  return me.role !== "admin" && me.role !== "superadmin";
}

/**
 * Tras login (estilo apps grandes): Onboard → Setup → Permisos → inicio.
 */
export function AuthenticatedClientGate({ children }: { children: ReactNode }) {
  const me = useQuery(api.users.getMe);
  const { signOut } = useAuthActions();
  const [permissionsDone, setPermissionsDone] = useState<boolean | null>(null);
  const [onboardingSeen, setOnboardingSeen] = useState<boolean | null>(null);
  const [locationDenied, setLocationDenied] = useState(false);

  useEffect(() => {
    let active = true;
    void Promise.all([
      hasCompletedClientPermissionsIntro(),
      hasSeenClientOnboarding(),
    ]).then(([permissions, onboard]) => {
      if (!active) {
        return;
      }
      setPermissionsDone(permissions);
      setOnboardingSeen(onboard);
    });
    return () => {
      active = false;
    };
  }, []);

  const finishOnboarding = useCallback(async () => {
    await markClientOnboardingSeen();
    setOnboardingSeen(true);
  }, []);

  const finishPermissions = useCallback(async () => {
    await markClientPermissionsIntroDone();
    setPermissionsDone(true);
    setLocationDenied(false);
  }, []);

  const bootReady =
    me !== undefined && permissionsDone !== null && onboardingSeen !== null;

  let phase: PostAuthPhase = "loading";
  if (bootReady && me !== null) {
    const needsOnboarding =
      shouldShowPostLoginOnboarding(me) && onboardingSeen === false;
    if (needsOnboarding) {
      phase = "onboarding";
    } else if (!isClientBasicSetupComplete(me)) {
      phase = "setup";
    } else if (!permissionsDone) {
      phase = locationDenied ? "location-denied" : "permissions";
    } else {
      phase = "ready";
    }
  } else if (bootReady && me === null) {
    phase = "loading";
  }

  if (phase === "loading") {
    return (
      <View
        style={{
          flex: 1,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: HERCOM_COLORS.canvas,
        }}
      >
        <ActivityIndicator color={HERCOM_COLORS.primary} />
      </View>
    );
  }

  if (phase === "onboarding") {
    return (
      <ClientOnboardingScreen
        onComplete={() => {
          void finishOnboarding();
        }}
      />
    );
  }

  if (phase === "setup") {
    return (
      <ClientSetupScreen
        onComplete={() => undefined}
        onBack={() => {
          void signOut();
        }}
      />
    );
  }

  if (phase === "permissions") {
    return (
      <ClientPermissionsScreen
        onLocationDenied={() => setLocationDenied(true)}
        onComplete={() => void finishPermissions()}
      />
    );
  }

  if (phase === "location-denied") {
    return (
      <ClientLocationDisabledScreen
        onContinue={() => void finishPermissions()}
      />
    );
  }

  return <>{children}</>;
}