import * as SecureStore from "expo-secure-store";

const KEY = "hercomPauseNotifications";

let paused = false;

export function isNotificationsPaused(): boolean {
  return paused;
}

export async function loadNotificationsPaused(): Promise<boolean> {
  paused = (await SecureStore.getItemAsync(KEY)) === "1";
  return paused;
}

export async function setNotificationsPaused(value: boolean): Promise<void> {
  paused = value;
  await SecureStore.setItemAsync(KEY, value ? "1" : "0");
}
