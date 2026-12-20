import { PermissionsAndroid, Platform } from "react-native";

/** Pide el micrófono en Android. En iOS el sistema lo pide al abrir el audio. */
export async function ensureMicrophonePermission(): Promise<boolean> {
  if (Platform.OS !== "android") {
    return true;
  }
  const already = await PermissionsAndroid.check(
    PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
  );
  if (already) {
    return true;
  }
  const result = await PermissionsAndroid.request(
    PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
    {
      title: "Micrófono para la llamada",
      message:
        "Hercom usa el micrófono solo para la llamada por internet con el cliente o el chofer, hasta que el chofer llega. El audio no se graba.",
      buttonPositive: "Permitir",
      buttonNegative: "Ahora no",
    },
  );
  return result === PermissionsAndroid.RESULTS.GRANTED;
}
