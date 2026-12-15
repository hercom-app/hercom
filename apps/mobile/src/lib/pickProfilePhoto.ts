import { useEffect, useRef, useState } from "react";
import { AppState, Platform } from "react-native";
import * as ImagePicker from "expo-image-picker";
import * as SecureStore from "expo-secure-store";
import { stageReadableLocalFile } from "./driverRegistration";
import { beginExternalAppHandoff } from "./suppressResumeBrandSplash";
import { waitForAppActive } from "./waitForAppActive";

export type PickedProfilePhoto = {
  uri: string;
  mimeType: string;
};

export type PhotoPickSource = "camera" | "gallery";

const TARGET_KEY = "hercom.photoPick.target";
const RESULT_KEY = "hercom.photoPick.result";

const PICKER_OPTIONS = {
  mediaTypes: ["images"] as ("images")[],
  quality: 0.7,
  /** El recorte nativo deja la actividad en blanco al volver. */
  allowsEditing: false,
};

type SourceRequest = {
  resolve: (source: PhotoPickSource | null) => void;
};

let sourceRequest: SourceRequest | null = null;
const sourceListeners = new Set<() => void>();
let recoveryPromise: Promise<void> | null = null;

function notifySourceListeners() {
  sourceListeners.forEach((listener) => listener());
}

/** Hoja propia. El aviso de Android, si abre la cámara encima, deja la app en blanco. */
export function requestPhotoSource(): Promise<PhotoPickSource | null> {
  return new Promise((resolve) => {
    sourceRequest?.resolve(null);
    sourceRequest = { resolve };
    notifySourceListeners();
  });
}

export function usePhotoSourceRequest() {
  const [open, setOpen] = useState(sourceRequest !== null);

  useEffect(() => {
    const listener = () => setOpen(sourceRequest !== null);
    sourceListeners.add(listener);
    return () => {
      sourceListeners.delete(listener);
    };
  }, []);

  function choose(source: PhotoPickSource | null) {
    const pending = sourceRequest;
    sourceRequest = null;
    setOpen(false);
    notifySourceListeners();
    setTimeout(() => pending?.resolve(source), Platform.OS === "android" ? 450 : 80);
  }

  return { open, choose };
}

async function waitUntilActivityReady(settleMs: number) {
  beginExternalAppHandoff();
  await waitForAppActive({
    currentState: AppState.currentState,
    subscribe: (onChange) => {
      const subscription = AppState.addEventListener("change", onChange);
      return () => subscription.remove();
    },
    delay: (ms) =>
      new Promise((resolve) => {
        setTimeout(resolve, ms);
      }),
    settleMs,
    maxWaitMs: 2000,
  });
}

async function stablePhoto(uri: string, mimeType: string): Promise<PickedProfilePhoto> {
  try {
    const file = await stageReadableLocalFile(uri, mimeType);
    return { uri: file.uri, mimeType };
  } catch {
    return { uri, mimeType };
  }
}

function assetFromResult(
  result: ImagePicker.ImagePickerResult | ImagePicker.ImagePickerErrorResult | null,
): { uri: string; mimeType: string } | null {
  if (result === null || !("canceled" in result) || result.canceled) {
    return null;
  }
  const asset = result.assets[0];
  if (asset === undefined) {
    return null;
  }
  return { uri: asset.uri, mimeType: asset.mimeType ?? "image/jpeg" };
}

async function clearTarget() {
  await SecureStore.deleteItemAsync(TARGET_KEY).catch(() => {});
}

export async function captureImage(
  source: PhotoPickSource,
  options?: { cameraType?: "front" | "back"; target?: string; settleMs?: number },
): Promise<PickedProfilePhoto | null> {
  const settleMs = options?.settleMs ?? (Platform.OS === "android" ? 600 : 40);
  await waitUntilActivityReady(settleMs);

  if (source === "camera") {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      throw new Error("Necesitamos la cámara para la foto.");
    }
  } else {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      throw new Error("Necesitamos acceso a la galería.");
    }
  }

  if (Platform.OS === "android") {
    await waitUntilActivityReady(200);
  }

  if (options?.target !== undefined) {
    await SecureStore.setItemAsync(TARGET_KEY, options.target);
  }
  beginExternalAppHandoff();

  try {
    const result =
      source === "camera"
        ? await ImagePicker.launchCameraAsync({
            ...PICKER_OPTIONS,
            ...(options?.cameraType !== undefined
              ? {
                  cameraType:
                    options.cameraType === "front"
                      ? ImagePicker.CameraType.front
                      : ImagePicker.CameraType.back,
                }
              : {}),
          })
        : await ImagePicker.launchImageLibraryAsync({
            ...PICKER_OPTIONS,
            ...(Platform.OS === "android" ? { legacy: true } : {}),
          });
    await clearTarget();
    beginExternalAppHandoff();
    const asset = assetFromResult(result);
    if (asset === null) {
      return null;
    }
    return stablePhoto(asset.uri, asset.mimeType);
  } catch (error) {
    await clearTarget();
    throw error;
  }
}

/** Cámara o galería. El cliente puede pedir la cámara frontal para la selfie. */
export function promptProfilePhoto(options?: {
  cameraType?: "front" | "back";
  target?: string;
}): Promise<PickedProfilePhoto | null> {
  return requestPhotoSource().then((source) => {
    if (source === null) {
      return null;
    }
    return captureImage(source, { ...options, settleMs: Platform.OS === "android" ? 200 : 40 });
  });
}

/** Si Android mata la actividad, la foto vuelve al volver a abrir Hercom. */
export function ensurePendingPhotoRecovered(): Promise<void> {
  if (recoveryPromise === null) {
    recoveryPromise = recoverPendingPhoto();
  }
  return recoveryPromise;
}

async function recoverPendingPhoto() {
  const target = await SecureStore.getItemAsync(TARGET_KEY).catch(() => null);
  let pending: ImagePicker.ImagePickerResult | ImagePicker.ImagePickerErrorResult | null = null;
  try {
    pending = await ImagePicker.getPendingResultAsync();
  } catch {
    pending = null;
  }
  if (target === null) {
    return;
  }
  const asset = assetFromResult(pending);
  if (asset === null) {
    await clearTarget();
    return;
  }
  const photo = await stablePhoto(asset.uri, asset.mimeType);
  await SecureStore.setItemAsync(
    RESULT_KEY,
    JSON.stringify({ target, uri: photo.uri, mimeType: photo.mimeType }),
  );
  await clearTarget();
}

export async function readRecoveredPhoto(target: string): Promise<PickedProfilePhoto | null> {
  await ensurePendingPhotoRecovered();
  const raw = await SecureStore.getItemAsync(RESULT_KEY).catch(() => null);
  if (raw === null) {
    return null;
  }
  let parsed: { target?: string; uri?: string; mimeType?: string };
  try {
    parsed = JSON.parse(raw) as { target?: string; uri?: string; mimeType?: string };
  } catch {
    await SecureStore.deleteItemAsync(RESULT_KEY).catch(() => {});
    return null;
  }
  if (parsed.target !== target || parsed.uri === undefined) {
    return null;
  }
  await SecureStore.deleteItemAsync(RESULT_KEY).catch(() => {});
  return { uri: parsed.uri, mimeType: parsed.mimeType ?? "image/jpeg" };
}

export function useRecoveredLocalPhoto(
  target: string,
  onPhoto: (photo: PickedProfilePhoto) => void,
) {
  const onPhotoRef = useRef(onPhoto);
  onPhotoRef.current = onPhoto;

  useEffect(() => {
    let alive = true;
    void readRecoveredPhoto(target).then((photo) => {
      if (alive && photo !== null) {
        onPhotoRef.current(photo);
      }
    });
    return () => {
      alive = false;
    };
  }, [target]);
}
