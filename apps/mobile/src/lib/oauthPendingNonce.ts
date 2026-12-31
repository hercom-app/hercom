import * as SecureStore from "expo-secure-store";

const PENDING_NONCE_KEY = "hercom.oauth.pendingNonce";

export async function savePendingOAuthNonce(nonce: string): Promise<void> {
  await SecureStore.setItemAsync(PENDING_NONCE_KEY, nonce);
}

export async function readPendingOAuthNonce(): Promise<string | null> {
  const value = await SecureStore.getItemAsync(PENDING_NONCE_KEY);
  if (value === null || value.trim() === "") {
    return null;
  }
  return value;
}

export async function clearPendingOAuthNonce(): Promise<void> {
  await SecureStore.deleteItemAsync(PENDING_NONCE_KEY);
}
