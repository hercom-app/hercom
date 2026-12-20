import { ActivityIndicator, Image, Modal, Pressable, Text, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { HERCOM_COLORS, MOBILITY, POPPINS, UBER_RADIUS } from "../constants/theme";
import { SHEET_SHADOW } from "./ui";

export type ModeSwitchTarget = "driver" | "client";

const COPY: Record<
  ModeSwitchTarget,
  { title: string; message: string; image: number }
> = {
  driver: {
    title: "Modo chofer",
    message: "Está a punto de pasar a modo chofer ¿está seguro?",
    image: require("../../assets/images/mode-to-driver.png"),
  },
  client: {
    title: "Modo cliente",
    message: "¿Seguro que desea solicitar un servicio?",
    image: require("../../assets/images/mode-to-client.png"),
  },
};

type ModeSwitchConfirmSheetProps = {
  visible: boolean;
  target: ModeSwitchTarget | null;
  onCancel: () => void;
  onConfirm: () => void;
  loading?: boolean;
};

/** Confirmación de cambio de modo — hoja blanca desde abajo (MOBILITY). */
export function ModeSwitchConfirmSheet({
  visible,
  target,
  onCancel,
  onConfirm,
  loading = false,
}: ModeSwitchConfirmSheetProps) {
  const insets = useSafeAreaInsets();
  if (target === null) {
    return null;
  }
  const { title, message, image } = COPY[target];

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onCancel}
    >
      <View
        style={{
          flex: 1,
          justifyContent: "flex-end",
          backgroundColor: "rgba(11, 11, 12, 0.45)",
        }}
      >
        <Pressable style={{ flex: 1 }} onPress={onCancel} accessibilityLabel="Cerrar" />
        <View
          style={[
            {
              backgroundColor: HERCOM_COLORS.surface,
              borderTopLeftRadius: UBER_RADIUS.sheet,
              borderTopRightRadius: UBER_RADIUS.sheet,
              paddingHorizontal: 20,
              paddingTop: 10,
              paddingBottom: insets.bottom + 16,
            },
            SHEET_SHADOW,
          ]}
        >
          <View style={{ alignItems: "center", paddingBottom: 12 }}>
            <View
              style={{
                width: 40,
                height: 4,
                borderRadius: 4,
                backgroundColor: HERCOM_COLORS.border,
              }}
            />
          </View>
          <Image
            source={image}
            accessibilityIgnoresInvertColors
            resizeMode="contain"
            style={{ width: "100%", height: 210, marginBottom: 8 }}
          />
          <Text
            style={{
              fontFamily: POPPINS.bold,
              fontSize: 26,
              lineHeight: 32,
              color: HERCOM_COLORS.text,
            }}
          >
            {title}
          </Text>
          <Text
            style={{
              marginTop: 10,
              fontFamily: POPPINS.regular,
              fontSize: 20,
              lineHeight: 28,
              color: HERCOM_COLORS.text,
            }}
          >
            {message}
          </Text>
          <View style={{ flexDirection: "row", gap: 12, marginTop: 28 }}>
            <TouchableOpacity
              activeOpacity={0.85}
              disabled={loading}
              onPress={onCancel}
              accessibilityRole="button"
              accessibilityLabel="No"
              style={{
                flex: 1,
                minHeight: 56,
                borderRadius: MOBILITY.radius.control,
                borderWidth: 1.5,
                borderColor: HERCOM_COLORS.primary,
                backgroundColor: HERCOM_COLORS.surface,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Text
                style={{
                  fontFamily: POPPINS.semibold,
                  fontSize: 20,
                  lineHeight: 26,
                  color: HERCOM_COLORS.primary,
                }}
              >
                No
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              activeOpacity={0.85}
              disabled={loading}
              onPress={onConfirm}
              accessibilityRole="button"
              accessibilityLabel="Sí"
              style={{
                flex: 1,
                minHeight: 56,
                borderRadius: MOBILITY.radius.control,
                backgroundColor: HERCOM_COLORS.primary,
                opacity: loading ? 0.7 : 1,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              {loading ? (
                <ActivityIndicator color={HERCOM_COLORS.white} />
              ) : (
                <Text
                  style={{
                    fontFamily: POPPINS.bold,
                    fontSize: 20,
                    lineHeight: 26,
                    color: HERCOM_COLORS.white,
                  }}
                >
                  Sí
                </Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}