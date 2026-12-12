import { Alert, Pressable, StyleSheet, Text } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAppMode } from "../contexts/AppModeContext";
import { HERCOM_COLORS, POPPINS } from "../constants/theme";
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

  function confirmClientToDriver() {
    Alert.alert(
      "Modo chofer",
      "Está a punto de pasar a modo chofer ¿está seguro?",
      [
        { text: "No", style: "cancel" },
        { text: "Sí", onPress: () => void setMode("driver") },
      ],
    );
  }

  function confirmDriverToClient() {
    Alert.alert(
      "Modo cliente",
      "¿Seguro que desea solicitar un servicio?",
      [
        { text: "No", style: "cancel" },
        { text: "Sí", onPress: () => void setMode("client") },
      ],
    );
  }

  async function handleModeSwitch() {
    if (mode === "client") {
      if (canUseDriverMode) {
        confirmClientToDriver();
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
    confirmDriverToClient();
  }

  const label = mode === "client" ? "Modo conductor" : "Modo cliente";

  if (appearance === "account") {
    return (
      <Pressable
        onPress={() => void handleModeSwitch()}
        accessibilityRole="button"
        accessibilityLabel={label}
        style={accountStyles.button}
      >
        <Ionicons name="car-outline" size={18} color={HERCOM_COLORS.primary} />
        <Text style={accountStyles.label}>{label}</Text>
      </Pressable>
    );
  }

  return <UiButton label={label} onPress={() => void handleModeSwitch()} />;
}

const accountStyles = StyleSheet.create({
  button: {
    minHeight: 52,
    borderRadius: 16,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E5E7EB",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  label: {
    fontFamily: POPPINS.bold,
    fontSize: 15,
    color: HERCOM_COLORS.text,
  },
});
