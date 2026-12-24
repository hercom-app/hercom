import { useEffect, useRef } from "react";
import { AppState, Platform } from "react-native";
import { useMutation, useQuery } from "convex/react";
import { api } from "@proyecto/backend";
import * as Device from "expo-device";
import Constants, { ExecutionEnvironment } from "expo-constants";
import {
  isNotificationsPaused,
  loadNotificationsPaused,
} from "../lib/notificationsPause";

/** Push remoto no está en Expo Go (SDK 53+). Hace falta development build. */
const isExpoGo =
  Constants.executionEnvironment === ExecutionEnvironment.StoreClient;

type NotificationsModule = typeof import("expo-notifications");

function getNotifications(): NotificationsModule | null {
  if (isExpoGo) {
    return null;
  }
  // Carga perezosa: en Expo Go el import estático rompe el arranque.
  return require("expo-notifications") as NotificationsModule;
}

const Notifications = getNotifications();

if (Notifications !== null) {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: !isNotificationsPaused(),
      shouldShowList: !isNotificationsPaused(),
      shouldPlaySound: !isNotificationsPaused(),
      shouldSetBadge: !isNotificationsPaused(),
    }),
  });
}

async function ensureAndroidChannel() {
  if (Platform.OS !== "android" || Notifications === null) {
    return;
  }
  await Notifications.setNotificationChannelAsync("default", {
    name: "Hercom",
    importance: Notifications.AndroidImportance.HIGH,
    vibrationPattern: [0, 250, 250, 250],
    lightColor: "#007AFF",
  });
}

async function registerExpoPushToken(): Promise<string | null> {
  if (Notifications === null || !Device.isDevice) {
    return null;
  }
  await ensureAndroidChannel();

  const isGranted = (
    permissions: Awaited<ReturnType<typeof Notifications.getPermissionsAsync>>,
  ) => {
    const value = permissions as {
      granted?: boolean;
      status?: string;
      ios?: { status?: number };
    };
    if (value.granted === true || value.status === "granted") {
      return true;
    }
    if (
      value.ios?.status === Notifications.IosAuthorizationStatus.AUTHORIZED ||
      value.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL
    ) {
      return true;
    }
    return false;
  };

  let permissions = await Notifications.getPermissionsAsync();
  if (!isGranted(permissions)) {
    permissions = await Notifications.requestPermissionsAsync();
  }
  if (!isGranted(permissions)) {
    return null;
  }

  const projectId =
    Constants.expoConfig?.extra?.eas?.projectId ??
    Constants.easConfig?.projectId;
  const tokenResponse = await Notifications.getExpoPushTokenAsync(
    projectId !== undefined ? { projectId } : undefined,
  );
  return tokenResponse.data;
}

/**
 * Registra el token Expo Push y dispara notificación local al llegar
 * avisos nuevos de Convex (ofertas, aceptación, etc.).
 * En Expo Go solo actualiza la lista in-app (sin push remoto).
 */
async function syncAppIconBadge(count: number, clearTray: boolean) {
  if (Notifications === null) {
    return;
  }
  try {
    await Notifications.setBadgeCountAsync(count);
    if (clearTray || count === 0) {
      await Notifications.dismissAllNotificationsAsync();
    }
  } catch {
    /* El lanzador puede no admitir el número del ícono. */
  }
}

export function NotificationBridge() {
  const notifications = useQuery(api.notifications.listMine, { limit: 20 });
  const unreadNotifications = useQuery(api.notifications.getUnreadCount);
  const supportUnread = useQuery(api.support.getMyUnreadCount);
  const saveExpoPushToken = useMutation(api.users.saveExpoPushToken);
  const seenIdsRef = useRef<Set<string>>(new Set());
  const primedRef = useRef(false);
  const badgeCount =
    unreadNotifications === undefined || supportUnread === undefined
      ? null
      : unreadNotifications + supportUnread;
  const previousBadgeRef = useRef<number | null>(null);

  useEffect(() => {
    void loadNotificationsPaused();
  }, []);

  useEffect(() => {
    if (Notifications === null) {
      return;
    }
    let cancelled = false;
    void (async () => {
      try {
        const token = await registerExpoPushToken();
        if (cancelled || token === null) {
          return;
        }
        await saveExpoPushToken({ token });
      } catch (error) {
        console.warn(
          "No se pudo registrar notificaciones push:",
          error instanceof Error ? error.message : error,
        );
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [saveExpoPushToken]);

  useEffect(() => {
    if (badgeCount === null) {
      return;
    }
    const previous = previousBadgeRef.current;
    previousBadgeRef.current = badgeCount;
    const openedMessages = previous !== null && badgeCount < previous;
    void syncAppIconBadge(badgeCount, openedMessages || badgeCount === 0);
  }, [badgeCount]);

  useEffect(() => {
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active" && badgeCount !== null) {
        void syncAppIconBadge(badgeCount, badgeCount === 0);
      }
    });
    return () => {
      subscription.remove();
    };
  }, [badgeCount]);

  useEffect(() => {
    return () => {
      void syncAppIconBadge(0, true);
    };
  }, []);

  useEffect(() => {
    if (notifications === undefined || Notifications === null) {
      return;
    }
    if (!primedRef.current) {
      for (const item of notifications) {
        seenIdsRef.current.add(item._id);
      }
      primedRef.current = true;
      return;
    }
    for (const item of notifications) {
      if (seenIdsRef.current.has(item._id)) {
        continue;
      }
      seenIdsRef.current.add(item._id);
      if (item.readAt !== undefined || isNotificationsPaused()) {
        continue;
      }
      void Notifications.scheduleNotificationAsync({
        content: {
          title: item.title,
          body: item.message,
          sound: true,
          ...(Platform.OS === "android" ? { channelId: "default" } : {}),
        },
        trigger: null,
      }).catch(() => {
        /* Expo Go / permisos: ignorar */
      });
    }
  }, [notifications]);

  return null;
}
