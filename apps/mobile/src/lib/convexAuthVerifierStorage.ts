import * as SecureStore from "expo-secure-store";

function verifierStorageKey(): string {
  const convexUrl = process.env.EXPO_PUBLIC_CONVEX_URL ?? "";
  return `__convexAuthOAuthVerifier_${convexUrl.replace(/[^a-zA-Z0-9]/g, "")}`;
}

export async function readConvexAuthVerifier(): Promise<string | null> {
  return await SecureStore.getItemAsync(verifierStorageKey());
}

export async function restoreConvexAuthVerifier(
  verifier: string | null,
): Promise<void> {
  if (verifier === null || verifier === "") {
    return;
  }
  await SecureStore.setItemAsync(verifierStorageKey(), verifier);
}
