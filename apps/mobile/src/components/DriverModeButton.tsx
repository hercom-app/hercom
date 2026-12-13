import { useState } from "react";
import { Alert, Pressable, StyleSheet, Text } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAppMode } from "../contexts/AppModeContext";
import { HERCOM_COLORS, POPPINS } from "../constants/theme";
import { UiButton } from "./ui";
import {
  ModeSwitchConfirmSheet,
  type ModeSwitchTarget,
} from "./ModeSwitchConfirmSheet";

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
  const [confirmTarget, setConfirmTarget] = useState<ModeSwitchTarget | null>(null);
  const [switching, setSwitching] = useState(false);

  async function handleModeSwitch() {
    if (mode === "client") {
      if (canUseDriverMode) {
        setConfirmTarget("driver");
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
    setConfirmTarget("client");
  }

  async function confirmSwitch() {
    if (confirmTarget === null) {
      return;
    }
    const next = confirmTarget;
    setSwitching(true);
    try {
      await setMode(next);
      setConfirmTarget(null);
    } finally {
      setSwitching(false);
    }
  }

  const label = mode === "client" ? "Modo conductor" : "Modo cliente";

  return (
    <>
      {appearance === "account" ? (
        <Pressable
          onPress={() => void handleModeSwitch()}
          accessibilityRole="button"
          accessibilityLabel={label}
          style={accountStyles.button}
        >
          <Ionicons name="car-outline" size={18} color={HERCOM_COLORS.primary} />
          <Text style={accountStyles.label}>{label}</Text>
        </Pressable>
      ) : (
        <UiButton label={label} onPress={() => void handleModeSwitch()} />
      )}
      <ModeSwitchConfirmSheet
        visible={confirmTarget !== null}
        target={confirmTarget}
        loading={switching}
        onCancel={() => {
          if (!switching) {
            setConfirmTarget(null);
          }
        }}
        onConfirm={() => void confirmSwitch()}
      />
    </>
  );
}

const accountStyles = StyleSheet.create({
  button: {
    minHeight: 52,
    borderRadius: 16,
    backgroundColor: HERCOM_COLORS.surface,
    borderWidth: 1,
    borderColor: HERCOM_COLORS.border,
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