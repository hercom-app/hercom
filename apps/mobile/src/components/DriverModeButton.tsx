import { Alert } from "react-native";
import { useAppMode } from "../contexts/AppModeContext";
import { AccountSecondaryButton } from "./client/ClientAccountUi";
import { UiButton } from "./ui";

/** Cambio a modo conductor, fuera del menú principal. */
export function DriverModeButton({
  appearance = "default",
}: {
  appearance?: "default" | "account";
} = {}) {
  const {
    mode,
    setMode,
    canUseDriverMode,
    driverApplicationStatus,
    openDriverRegistration,
  } = useAppMode();

  async function handleModeSwitch() {
    if (mode === "client") {
      if (canUseDriverMode) {
        await setMode("driver");
        return;
      }
      if (driverApplicationStatus === "pending") {
        Alert.alert(
          "Solicitud en revisión",
          "Tu registro de chofer está siendo validado por Hercom. Te avisaremos cuando esté habilitado.",
        );
        return;
      }
      if (driverApplicationStatus === "rejected") {
        Alert.alert(
          "Solicitud no aprobada",
          "Tu solicitud anterior no fue aprobada. Puedes enviar una nueva con datos actualizados.",
          [
            { text: "Cancelar", style: "cancel" },
            { text: "Reintentar", onPress: () => openDriverRegistration() },
          ],
        );
        return;
      }
      openDriverRegistration();
      return;
    }
    await setMode("client");
  }

  const label = mode === "client" ? "Modo conductor" : "Modo cliente";

  if (appearance === "account") {
    return (
      <AccountSecondaryButton
        label={label}
        onPress={() => void handleModeSwitch()}
      />
    );
  }

  return <UiButton label={label} onPress={() => void handleModeSwitch()} />;
}
