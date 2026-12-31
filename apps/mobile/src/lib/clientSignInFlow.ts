import * as SecureStore from "expo-secure-store";

/** Bump al cambiar el onboarding Figma: quien ya lo vio en Expo Go vuelve a verlo. */
const ONBOARDING_KEY = "hercom.clientOnboardingSeen.figma2";
const PERMISSIONS_INTRO_KEY = "hercom.clientPermissionsIntroDone";

export async function hasSeenClientOnboarding(): Promise<boolean> {
  return (await SecureStore.getItemAsync(ONBOARDING_KEY).catch(() => null)) === "1";
}

export async function markClientOnboardingSeen(): Promise<void> {
  await SecureStore.setItemAsync(ONBOARDING_KEY, "1");
}

export async function hasCompletedClientPermissionsIntro(): Promise<boolean> {
  return (await SecureStore.getItemAsync(PERMISSIONS_INTRO_KEY).catch(() => null)) === "1";
}

export async function markClientPermissionsIntroDone(): Promise<void> {
  await SecureStore.setItemAsync(PERMISSIONS_INTRO_KEY, "1");
}

export function isClientBasicSetupComplete(
  user: {
    firstName?: string | null;
    firstLastName?: string | null;
    role?: string | null;
  } | null | undefined,
): boolean {
  if (user === null || user === undefined) {
    return false;
  }
  if (user.role === "admin" || user.role === "superadmin") {
    return true;
  }
  return (
    (user.firstName?.trim() ?? "") !== "" && (user.firstLastName?.trim() ?? "") !== ""
  );
}