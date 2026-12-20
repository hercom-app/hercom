import { Modal, Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { HERCOM_COLORS, POPPINS } from "../constants/theme";
import { usePhotoSourceRequest, type PhotoPickSource } from "../lib/pickProfilePhoto";

function SourceButton({
  label,
  onPress,
  primary = false,
}: {
  label: string;
  onPress: () => void;
  primary?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={{
        minHeight: 56,
        borderRadius: 16,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: primary ? HERCOM_COLORS.primary : HERCOM_COLORS.white,
        borderWidth: primary ? 0 : 1.5,
        borderColor: HERCOM_COLORS.primary,
        marginBottom: 10,
      }}
    >
      <Text
        style={{
          fontFamily: POPPINS.bold,
          fontSize: 17,
          color: primary ? HERCOM_COLORS.white : HERCOM_COLORS.primary,
        }}
      >
        {label}
      </Text>
    </Pressable>
  );
}

/** Elige cámara o galería sin el aviso nativo que deja la pantalla en blanco. */
export function PhotoSourceHost() {
  const insets = useSafeAreaInsets();
  const { open, choose } = usePhotoSourceRequest();

  function pick(source: PhotoPickSource | null) {
    choose(source);
  }

  return (
    <Modal visible={open} transparent animationType="fade" onRequestClose={() => pick(null)}>
      <Pressable
        onPress={() => pick(null)}
        style={{ flex: 1, justifyContent: "flex-end", backgroundColor: "rgba(15, 23, 42, 0.45)" }}
      >
        <Pressable
          onPress={(event) => event.stopPropagation()}
          style={{
            backgroundColor: HERCOM_COLORS.white,
            borderTopLeftRadius: 24,
            borderTopRightRadius: 24,
            paddingHorizontal: 20,
            paddingTop: 20,
            paddingBottom: insets.bottom + 16,
          }}
        >
          <Text
            style={{
              fontFamily: POPPINS.bold,
              fontSize: 20,
              color: HERCOM_COLORS.text,
              marginBottom: 16,
            }}
          >
            Subir foto
          </Text>
          <SourceButton label="Tomar foto" primary onPress={() => pick("camera")} />
          <SourceButton label="Galería" onPress={() => pick("gallery")} />
          <SourceButton label="Cancelar" onPress={() => pick(null)} />
        </Pressable>
      </Pressable>
    </Modal>
  );
}
