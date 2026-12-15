import { ActionSheetIOS, Alert, Platform } from "react-native";
import * as ImagePicker from "expo-image-picker";
import { beginExternalAppHandoff } from "./suppressResumeBrandSplash";

export type PickedProfilePhoto = {
  uri: string;
  mimeType: string;
};

const PICKER_OPTIONS = {
  mediaTypes: ["images"] as const,
  quality: 0.7,
  /** El recorte nativo deja la actividad en blanco al volver. */
  allowsEditing: false,
};

/** El aviso de Android tiene que cerrarse antes de abrir cámara o galería. */
export function afterNativeDialog(): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, Platform.OS === "android" ? 500 : 80);
  });
}

async function pickFromCamera(cameraType?: "front" | "back"): Promise<PickedProfilePhoto | null> {
  const permission = await ImagePicker.requestCameraPermissionsAsync();
  if (!permission.granted) {
    throw new Error("Necesitamos la cámara para la foto.");
  }
  beginExternalAppHandoff();
  await afterNativeDialog();
  const result = await ImagePicker.launchCameraAsync({
    ...PICKER_OPTIONS,
    ...(cameraType !== undefined
      ? {
          cameraType:
            cameraType === "front" ? ImagePicker.CameraType.front : ImagePicker.CameraType.back,
        }
      : {}),
  });
  beginExternalAppHandoff();
  const asset = result.canceled ? undefined : result.assets[0];
  if (asset === undefined) {
    return null;
  }
  return { uri: asset.uri, mimeType: asset.mimeType ?? "image/jpeg" };
}

async function pickFromGallery(): Promise<PickedProfilePhoto | null> {
  const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!permission.granted) {
    throw new Error("Necesitamos acceso a la galería.");
  }
  beginExternalAppHandoff();
  await afterNativeDialog();
  const result = await ImagePicker.launchImageLibraryAsync(PICKER_OPTIONS);
  beginExternalAppHandoff();
  const asset = result.canceled ? undefined : result.assets[0];
  if (asset === undefined) {
    return null;
  }
  return { uri: asset.uri, mimeType: asset.mimeType ?? "image/jpeg" };
}

/** Cámara o galería. El cliente puede pedir la cámara frontal para la selfie. */
export function promptProfilePhoto(options?: {
  cameraType?: "front" | "back";
}): Promise<PickedProfilePhoto | null> {
  return new Promise((resolve, reject) => {
    const run = (source: "camera" | "gallery") => {
      const pick =
        source === "camera" ? pickFromCamera(options?.cameraType) : pickFromGallery();
      void pick().then(resolve).catch(reject);
    };

    if (Platform.OS === "ios") {
      ActionSheetIOS.showActionSheetWithOptions(
        {
          options: ["Cancelar", "Tomar foto", "Elegir de galería"],
          cancelButtonIndex: 0,
        },
        (index) => {
          if (index === 1) {
            run("camera");
            return;
          }
          if (index === 2) {
            run("gallery");
            return;
          }
          resolve(null);
        },
      );
      return;
    }

    Alert.alert("Subir foto", "Puedes tomarla o elegirla de tu galería.", [
      { text: "Cancelar", style: "cancel", onPress: () => resolve(null) },
      { text: "Tomar foto", onPress: () => run("camera") },
      { text: "Galería", onPress: () => run("gallery") },
    ]);
  });
}
