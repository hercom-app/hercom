import { useCallback, useRef } from "react";
import { Alert, BackHandler } from "react-native";
import { useAndroidBackHandler } from "./useAndroidBackHandler";

/**
 * Si ningún paso interno consume el atrás, pregunta antes de cerrar.
 * En Android el listener del padre corre después de los de cada pantalla.
 */
export function useConfirmExitOnBack() {
  const asking = useRef(false);

  const onBack = useCallback(() => {
    if (asking.current) {
      return true;
    }
    asking.current = true;
    Alert.alert(
      "¿Desea salir de Hercom?",
      undefined,
      [
        {
          text: "Cancelar",
          style: "cancel",
          onPress: () => {
            asking.current = false;
          },
        },
        {
          text: "Salir",
          style: "destructive",
          onPress: () => {
            asking.current = false;
            // En el APK, MainActivity.invokeDefaultOnBackPressed cierra la tarea.
            // exitApp() solo no basta: Android 12+ minimiza la actividad raíz.
            BackHandler.exitApp();
          },
        },
      ],
      {
        cancelable: true,
        onDismiss: () => {
          asking.current = false;
        },
      },
    );
    return true;
  }, []);

  useAndroidBackHandler(onBack);
}
