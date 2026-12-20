import { useState } from "react";
import { Alert, Image, Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAppMode } from "../contexts/AppModeContext";
import { HERCOM_COLORS, MOBILITY, POPPINS } from "../constants/theme";
import { MobilityCtaButton } from "./MobilityCtaButton";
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
  const insets = useSafeAreaInsets();
  const [confirmTarget, setConfirmTarget] = useState<ModeSwitchTarget | null>(null);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [switching, setSwitching] = useState(false);

  async function handleModeSwitch() {
    if (mode === "client") {
      if (canUseDriverMode) {
        setConfirmTarget("driver");
        return;
      }
      if (driverApplicationStatus === "pending") {
        setReviewOpen(true);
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
      <Modal
        visible={reviewOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setReviewOpen(false)}
      >
        <View
          style={{
            flex: 1,
            justifyContent: "flex-end",
            backgroundColor: "rgba(11, 11, 12, 0.45)",
          }}
        >
          <Pressable
            style={{ flex: 1 }}
            onPress={() => setReviewOpen(false)}
            accessibilityLabel="Cerrar"
          />
          <View
            style={{
              backgroundColor: MOBILITY.surface,
              borderTopLeftRadius: 24,
              borderTopRightRadius: 24,
              paddingHorizontal: 20,
              paddingTop: 12,
              paddingBottom: insets.bottom + 16,
            }}
          >
            <Image
              source={require("../../assets/images/consulta-inscripcion.png")}
              accessibilityLabel="Solicitud de chofer en revisión"
              resizeMode="contain"
              style={{ width: "100%", height: 210 }}
            />
            <Text
              style={{
                marginTop: 4,
                textAlign: "center",
                fontFamily: POPPINS.bold,
                fontSize: 28,
                lineHeight: 34,
                color: MOBILITY.ink,
              }}
            >
              Solicitud en revisión
            </Text>
            <Text
              style={{
                marginTop: 8,
                textAlign: "center",
                fontFamily: POPPINS.regular,
                fontSize: 15,
                lineHeight: 22,
                color: MOBILITY.muted,
              }}
            >
              Tu registro de chofer está siendo validado por Hercom. Te avisaremos
              cuando esté habilitado.
            </Text>
            <MobilityCtaButton
              label="Entendido"
              onPress={() => setReviewOpen(false)}
              style={{ marginTop: 20 }}
            />
          </View>
        </View>
      </Modal>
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
    borderWidth: 1.5,
    borderColor: HERCOM_COLORS.primary,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  label: {
    fontFamily: POPPINS.bold,
    fontSize: 15,
    color: HERCOM_COLORS.primary,
  },
});