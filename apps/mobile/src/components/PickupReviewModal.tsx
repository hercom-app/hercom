import { Modal, Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { HERCOM_COLORS, MOBILITY, POPPINS } from "../constants/theme";

export const PICKUP_REVIEW_DISCLAIMER =
  "Hercom no se responsabiliza por ingresar mal el dato de punto de partida.";

type PickupReviewModalProps = {
  visible: boolean;
  pickupAddress: string;
  destinationAddress: string;
  confirming: boolean;
  onClose: () => void;
  onConfirm: () => void;
  onEditRoute: () => void;
};

/** Antes del anticipo: el cliente revisa el punto de partida. */
export function PickupReviewModal({
  visible,
  pickupAddress,
  destinationAddress,
  confirming,
  onClose,
  onConfirm,
  onEditRoute,
}: PickupReviewModalProps) {
  const insets = useSafeAreaInsets();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View
        style={{
          flex: 1,
          justifyContent: "flex-end",
          backgroundColor: "rgba(11, 11, 12, 0.45)",
        }}
      >
        <View
          style={{
            backgroundColor: HERCOM_COLORS.surface,
            borderTopLeftRadius: 28,
            borderTopRightRadius: 28,
            paddingHorizontal: 16,
            paddingTop: 8,
            paddingBottom: insets.bottom + 16,
          }}
        >
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              minHeight: 44,
            }}
          >
            <TouchableOpacity
              onPress={onClose}
              accessibilityRole="button"
              accessibilityLabel="Volver"
              style={{
                width: 44,
                height: 44,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Ionicons name="chevron-back" size={26} color={HERCOM_COLORS.text} />
            </TouchableOpacity>
            <Text
              style={{
                flex: 1,
                textAlign: "center",
                fontFamily: POPPINS.bold,
                fontSize: 18,
                color: HERCOM_COLORS.text,
                marginRight: 44,
              }}
            >
              Revisa el punto de partida
            </Text>
          </View>

          <Text
            style={{
              marginTop: 8,
              fontFamily: POPPINS.regular,
              fontSize: 14,
              lineHeight: 20,
              color: HERCOM_COLORS.textMuted,
            }}
          >
            Confirma que el chofer debe recogerte en este punto.
          </Text>

          <View
            style={{
              marginTop: 14,
              borderRadius: MOBILITY.radius.card,
              borderWidth: 1,
              borderColor: HERCOM_COLORS.border,
              padding: 14,
            }}
          >
            <Text
              style={{
                fontFamily: POPPINS.medium,
                fontSize: 12,
                color: HERCOM_COLORS.textMuted,
              }}
            >
              Punto de partida
            </Text>
            <Text
              style={{
                marginTop: 4,
                fontFamily: POPPINS.semibold,
                fontSize: 16,
                lineHeight: 22,
                color: HERCOM_COLORS.text,
              }}
            >
              {pickupAddress}
            </Text>
            <Text
              style={{
                marginTop: 12,
                fontFamily: POPPINS.medium,
                fontSize: 12,
                color: HERCOM_COLORS.textMuted,
              }}
            >
              Destino
            </Text>
            <Text
              style={{
                marginTop: 4,
                fontFamily: POPPINS.semibold,
                fontSize: 15,
                lineHeight: 21,
                color: HERCOM_COLORS.text,
              }}
            >
              {destinationAddress}
            </Text>
          </View>

          <Text
            style={{
              marginTop: 12,
              fontFamily: POPPINS.medium,
              fontSize: 13,
              lineHeight: 18,
              color: HERCOM_COLORS.danger,
            }}
          >
            {PICKUP_REVIEW_DISCLAIMER}
          </Text>

          <TouchableOpacity
            onPress={onConfirm}
            disabled={confirming}
            activeOpacity={0.85}
            accessibilityRole="button"
            accessibilityLabel="El punto de partida está bien"
            style={{
              marginTop: 16,
              height: 52,
              borderRadius: MOBILITY.radius.control,
              backgroundColor: HERCOM_COLORS.primary,
              alignItems: "center",
              justifyContent: "center",
              opacity: confirming ? 0.55 : 1,
            }}
          >
            <Text
              style={{
                fontFamily: POPPINS.bold,
                fontSize: 16,
                color: HERCOM_COLORS.white,
              }}
            >
              {confirming ? "Guardando…" : "El punto de partida está bien"}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={onEditRoute}
            disabled={confirming}
            activeOpacity={0.85}
            accessibilityRole="button"
            accessibilityLabel="Corregir ruta"
            style={{
              marginTop: 10,
              height: 52,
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
                fontSize: 16,
                color: HERCOM_COLORS.primary,
              }}
            >
              Corregir ruta
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}
