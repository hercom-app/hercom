import { Linking, Platform } from "react-native";
import Constants, { ExecutionEnvironment } from "expo-constants";
import * as Location from "expo-location";
import { requireOptionalNativeModule } from "expo-modules-core";
import { getLocationAccessStatus } from "./pickupLocation";

export type RequirementStatus = "ok" | "missing" | "unavailable";

export type SystemRequirementId =
  | "location"
  | "gps"
  | "notifications"
  | "sound"
  | "dnd"
  | "battery";

export type SystemRequirement = {
  id: SystemRequirementId;
  status: RequirementStatus;
  title: string;
  description: string;
  actionLabel: "Activar" | "Ajustar" | null;
};

type AppMode = "client" | "driver";

type NativeSystemChecks = {
  getSoundState: () => Promise<{ ringerNormal: boolean; ringVolume: number }>;
  isDoNotDisturbActive: () => Promise<boolean>;
  isPowerSaveMode: () => Promise<boolean>;
};

type NotificationsModule = typeof import("expo-notifications");

const isExpoGo =
  Constants.executionEnvironment === ExecutionEnvironment.StoreClient;

const COPY: Record<
  SystemRequirementId,
  { title: string; description: string }
> = {
  location: {
    title: "Ubicación",
    description: "Hercom necesita tu ubicación para el recojo y el viaje.",
  },
  gps: {
    title: "GPS del teléfono",
    description: "Activa la ubicación del teléfono para continuar.",
  },
  notifications: {
    title: "Notificaciones",
    description: "Así te avisamos cuando entra un viaje.",
  },
  sound: {
    title: "Sonido",
    description: "El teléfono no puede estar en silencio ni con el volumen en cero.",
  },
  dnd: {
    title: "No molestar",
    description: "Desactiva No molestar para oír los avisos de Hercom.",
  },
  battery: {
    title: "Ahorro de energía",
    description: "El ahorro de energía puede cortar el GPS y los avisos.",
  },
};

function nativeChecks(): NativeSystemChecks | null {
  if (Platform.OS !== "android" || isExpoGo) {
    return null;
  }
  try {
    return requireOptionalNativeModule<NativeSystemChecks>("HercomSystemChecks");
  } catch {
    return null;
  }
}

/** En un APK de Android, si falta el módulo nativo el chofer no puede operar. */
function nativeChecksRequired(): boolean {
  return Platform.OS === "android" && !isExpoGo;
}

function getNotifications(): NotificationsModule | null {
  if (isExpoGo) {
    return null;
  }
  try {
    return require("expo-notifications") as NotificationsModule;
  } catch {
    return null;
  }
}

function notificationGranted(
  permissions: Awaited<ReturnType<NotificationsModule["getPermissionsAsync"]>>,
  Notifications: NotificationsModule,
): boolean {
  const value = permissions as {
    granted?: boolean;
    status?: string;
    ios?: { status?: number };
  };
  if (value.granted === true || value.status === "granted") {
    return true;
  }
  return (
    value.ios?.status === Notifications.IosAuthorizationStatus.AUTHORIZED ||
    value.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL
  );
}

function row(
  id: SystemRequirementId,
  status: RequirementStatus,
  actionLabel: SystemRequirement["actionLabel"],
): SystemRequirement {
  return {
    id,
    status,
    title: COPY[id].title,
    description: COPY[id].description,
    actionLabel: status === "missing" ? actionLabel : null,
  };
}

async function readLocationRows(): Promise<SystemRequirement[]> {
  try {
    const status = await getLocationAccessStatus();
    const permission = await Location.getForegroundPermissionsAsync();
    const locationAction: SystemRequirement["actionLabel"] =
      permission.status === "denied" && permission.canAskAgain === false
        ? "Ajustar"
        : "Activar";
    return [
      row("location", status.permissionGranted ? "ok" : "missing", locationAction),
      row("gps", status.servicesEnabled ? "ok" : "missing", "Ajustar"),
    ];
  } catch {
    return [row("location", "missing", "Ajustar"), row("gps", "missing", "Ajustar")];
  }
}

async function readNotificationRow(): Promise<SystemRequirement> {
  const Notifications = getNotifications();
  if (Notifications === null) {
    return row("notifications", "unavailable", null);
  }
  try {
    const permissions = await Notifications.getPermissionsAsync();
    if (notificationGranted(permissions, Notifications)) {
      return row("notifications", "ok", null);
    }
    const canAsk = permissions.canAskAgain !== false && permissions.status !== "denied";
    return row("notifications", "missing", canAsk ? "Activar" : "Ajustar");
  } catch {
    return row("notifications", "unavailable", null);
  }
}

async function readNativeRow(
  id: "sound" | "dnd" | "battery",
): Promise<SystemRequirement> {
  const native = nativeChecks();
  if (native === null) {
    return row(id, nativeChecksRequired() ? "missing" : "unavailable", "Ajustar");
  }
  try {
    if (id === "sound") {
      const sound = await native.getSoundState();
      const ok = sound.ringerNormal && sound.ringVolume > 0;
      return row("sound", ok ? "ok" : "missing", "Ajustar");
    }
    if (id === "dnd") {
      const active = await native.isDoNotDisturbActive();
      return row("dnd", active ? "missing" : "ok", "Ajustar");
    }
    const saving = await native.isPowerSaveMode();
    return row("battery", saving ? "missing" : "ok", "Ajustar");
  } catch {
    return row(id, nativeChecksRequired() ? "missing" : "unavailable", "Ajustar");
  }
}

/** `unavailable` no bloquea: Expo Go o iOS. En el APK de Android, sonido, No molestar y ahorro sí bloquean. */
export function requirementsAreSatisfied(items: SystemRequirement[]): boolean {
  return items.length > 0 && items.every((item) => item.status !== "missing");
}

export async function readSystemRequirements(
  mode: AppMode,
): Promise<SystemRequirement[]> {
  const locationRows = await readLocationRows();
  if (mode === "client") {
    return locationRows;
  }
  const notifications = await readNotificationRow();
  const sound = await readNativeRow("sound");
  const dnd = await readNativeRow("dnd");
  const battery = await readNativeRow("battery");
  return [...locationRows, notifications, sound, dnd, battery];
}

async function openAppSettings(): Promise<void> {
  await Linking.openSettings();
}

/**
 * Pide el permiso si el sistema todavía lo permite.
 * Si ya fue denegado, abre los ajustes de la app.
 * En Android, Ajustar abre la pantalla del sistema de sonido, No molestar, batería o GPS.
 */
export async function openRequirementSetting(
  id: SystemRequirementId,
): Promise<void> {
  if (id === "location") {
    const current = await Location.getForegroundPermissionsAsync();
    if (current.status !== "granted" && current.canAskAgain !== false) {
      await Location.requestForegroundPermissionsAsync();
      return;
    }
    await openAppSettings();
    return;
  }

  if (id === "notifications") {
    const Notifications = getNotifications();
    if (Notifications === null) {
      await openAppSettings();
      return;
    }
    const current = await Notifications.getPermissionsAsync();
    if (
      !notificationGranted(current, Notifications) &&
      current.canAskAgain !== false &&
      current.status !== "denied"
    ) {
      await Notifications.requestPermissionsAsync();
      return;
    }
    await openAppSettings();
    return;
  }

  if (Platform.OS === "android") {
    const action =
      id === "sound"
        ? "android.settings.SOUND_SETTINGS"
        : id === "dnd"
          ? "android.settings.ZEN_MODE_SETTINGS"
          : id === "battery"
            ? "android.settings.BATTERY_SAVER_SETTINGS"
            : id === "gps"
              ? "android.settings.LOCATION_SOURCE_SETTINGS"
              : null;
    if (action !== null) {
      try {
        await Linking.sendIntent(action);
        return;
      } catch {
        await openAppSettings();
        return;
      }
    }
  }

  await openAppSettings();
}
