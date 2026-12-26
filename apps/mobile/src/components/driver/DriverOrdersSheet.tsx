import { Image, Modal, Pressable, Text, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { DrawerIcon } from "../DrawerIcons";
import { UiButton } from "../ui";
import { useAppTheme } from "../../contexts/ThemeContext";
import { MOBILITY, POPPINS } from "../../constants/theme";

type DriverOrdersSheetProps = {
  visible: boolean;
  onClose: () => void;
  onComplete: () => void;
};

/** Aviso de datos incompletos: sube desde abajo, igual que el radio. */
export function DriverOrdersSheet({ visible, onClose, onComplete }: DriverOrdersSheetProps) {
  const insets = useSafeAreaInsets();
  const { colors } = useAppTheme();

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable
        style={{ flex: 1, justifyContent: "flex-end", backgroundColor: "rgba(15, 23, 42, 0.35)" }}
        onPress={onClose}
      >
        <View style={{ alignItems: "flex-end", paddingHorizontal: 16, marginBottom: 12 }}>
          <TouchableOpacity
            onPress={onClose}
            accessibilityLabel="Cerrar"
            style={{
              width: 52,
              height: 52,
              borderRadius: 26,
              backgroundColor: "#FFFFFF",
              alignItems: "center",
              justifyContent: "center",
              borderWidth: 1,
              borderColor: "rgba(15, 23, 42, 0.12)",
              shadowColor: "#0F172A",
              shadowOpacity: 0.28,
              shadowRadius: 10,
              shadowOffset: { width: 0, height: 4 },
              elevation: 6,
            }}
          >
            <DrawerIcon name="close" color="#111827" size={22} />
          </TouchableOpacity>
        </View>
        <Pressable
          onPress={(event) => event.stopPropagation()}
          style={{
            backgroundColor: colors.surface,
            borderTopLeftRadius: MOBILITY.radius.sheet,
            borderTopRightRadius: MOBILITY.radius.sheet,
            paddingTop: 8,
            paddingHorizontal: 20,
            paddingBottom: insets.bottom + 16,
          }}
        >
          <Image
            source={require("../../../assets/images/completa-informacion.png")}
            accessibilityLabel="Completa tu información"
            resizeMode="contain"
            style={{ width: "100%", height: 280 }}
          />
          <Text
            style={{
              fontFamily: POPPINS.bold,
              fontSize: 22,
              lineHeight: 28,
              color: colors.textStrong,
              textAlign: "center",
            }}
          >
            Pedidos no disponibles
          </Text>
          <Text
            style={{
              marginTop: 8,
              marginBottom: 20,
              fontFamily: POPPINS.regular,
              fontSize: 15,
              lineHeight: 21,
              color: colors.steel,
              textAlign: "center",
            }}
          >
            Falta tu selfie y Yape o Plin. Sin eso no puedes conectarte ni recibir pedidos.
          </Text>
          <UiButton label="Completar información" onPress={onComplete} />
        </Pressable>
      </Pressable>
    </Modal>
  );
}
