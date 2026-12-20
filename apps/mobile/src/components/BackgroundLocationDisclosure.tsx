import { Modal, Pressable, Text, View } from "react-native";
import { HERCOM_COLORS, MOBILITY, POPPINS } from "../constants/theme";

type BackgroundLocationDisclosureProps = {
  visible: boolean;
  onAccept: () => void;
  onDecline: () => void;
};

/** Aviso propio, antes del permiso del sistema, para la ruta del viaje. */
export function BackgroundLocationDisclosure({
  visible,
  onAccept,
  onDecline,
}: BackgroundLocationDisclosureProps) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onDecline}>
      <View
        style={{
          flex: 1,
          backgroundColor: "rgba(15, 23, 42, 0.46)",
          justifyContent: "center",
          paddingHorizontal: 24,
        }}
      >
        <View
          style={{
            backgroundColor: HERCOM_COLORS.white,
            borderRadius: 28,
            paddingHorizontal: 22,
            paddingTop: 26,
            paddingBottom: 18,
          }}
        >
          <Text
            style={{
              fontFamily: POPPINS.bold,
              fontSize: 22,
              lineHeight: 28,
              color: HERCOM_COLORS.text,
              textAlign: "center",
            }}
          >
            Ubicación durante el viaje
          </Text>
          <Text
            style={{
              marginTop: 12,
              fontFamily: POPPINS.regular,
              fontSize: 15,
              lineHeight: 22,
              color: HERCOM_COLORS.textMuted,
            }}
          >
            Hercom recoge la ubicación precisa del chofer durante el viaje, también
            cuando la app no está abierta o usas Waze. Así el cliente y soporte ven
            la ruta real. El registro empieza al iniciar el viaje y se detiene al
            terminarlo. No se usa para publicidad.
          </Text>
          <Pressable
            onPress={onAccept}
            accessibilityRole="button"
            accessibilityLabel="Aceptar"
            style={{
              marginTop: 22,
              height: 52,
              borderRadius: MOBILITY.radius.control,
              backgroundColor: HERCOM_COLORS.primary,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Text
              style={{
                fontFamily: POPPINS.bold,
                fontSize: 17,
                color: HERCOM_COLORS.white,
              }}
            >
              Aceptar
            </Text>
          </Pressable>
          <Pressable
            onPress={onDecline}
            accessibilityRole="button"
            accessibilityLabel="Ahora no"
            style={{
              marginTop: 10,
              height: 52,
              borderRadius: MOBILITY.radius.control,
              borderWidth: 1.5,
              borderColor: HERCOM_COLORS.primary,
              backgroundColor: HERCOM_COLORS.white,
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
              Ahora no
            </Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}
