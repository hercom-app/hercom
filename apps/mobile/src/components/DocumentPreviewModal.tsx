import { useEffect, useState } from "react";
import { Image, Modal, Pressable, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as WebBrowser from "expo-web-browser";
import {
  AccountPrimaryButton,
  CLIENT_ACCOUNT_CANVAS,
} from "./client/ClientAccountUi";
import { MOBILITY, POPPINS, RADIUS } from "../constants/theme";

export type PreviewFile = {
  uri: string;
  name: string;
  kind: "image" | "pdf";
};

type DocumentPreviewModalProps = {
  file: PreviewFile | null;
  onClose: () => void;
};

/** Vista de documento alineada al sistema Mobility: imagen o PDF. */
export function DocumentPreviewModal({ file, onClose }: DocumentPreviewModalProps) {
  const insets = useSafeAreaInsets();
  const [error, setError] = useState<string | null>(null);
  const open = file !== null;

  useEffect(() => {
    if (file?.kind !== "pdf") {
      setError(null);
      return;
    }
    let cancelled = false;
    setError(null);
    void WebBrowser.openBrowserAsync(file.uri).catch(() => {
      if (!cancelled) {
        setError("No se pudo abrir el PDF.");
      }
    });
    return () => {
      cancelled = true;
    };
  }, [file?.kind, file?.uri]);

  async function openPdf() {
    if (file === null || file.kind !== "pdf") {
      return;
    }
    setError(null);
    try {
      await WebBrowser.openBrowserAsync(file.uri);
    } catch {
      setError("No se pudo abrir el PDF.");
    }
  }

  return (
    <Modal
      visible={open}
      animationType="slide"
      presentationStyle="fullScreen"
      onRequestClose={onClose}
    >
      <View
        style={{
          flex: 1,
          backgroundColor: CLIENT_ACCOUNT_CANVAS,
          paddingTop: insets.top,
        }}
      >
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            paddingHorizontal: 8,
            paddingBottom: 8,
          }}
        >
          <Pressable
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel="Cerrar"
            hitSlop={8}
            style={{
              width: 44,
              height: 44,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Ionicons name="close" size={26} color={MOBILITY.ink} />
          </Pressable>
          <Text
            numberOfLines={1}
            style={{
              flex: 1,
              textAlign: "center",
              fontFamily: POPPINS.semibold,
              fontSize: 17,
              color: MOBILITY.ink,
              marginRight: 44,
            }}
          >
            {file?.name ?? "Documento"}
          </Text>
        </View>

        {file?.kind === "image" ? (
          <View
            style={{
              flex: 1,
              margin: 16,
              marginBottom: insets.bottom + 16,
              borderRadius: RADIUS.card,
              backgroundColor: MOBILITY.surface,
              borderWidth: 1,
              borderColor: MOBILITY.border,
              overflow: "hidden",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Image
              source={{ uri: file.uri }}
              resizeMode="contain"
              style={{ width: "100%", height: "100%" }}
            />
          </View>
        ) : (
          <View
            style={{
              flex: 1,
              paddingHorizontal: 20,
              paddingBottom: insets.bottom + 16,
              justifyContent: "center",
            }}
          >
            <View
              style={{
                alignItems: "center",
                backgroundColor: MOBILITY.surface,
                borderRadius: RADIUS.card,
                borderWidth: 1,
                borderColor: MOBILITY.border,
                padding: 24,
              }}
            >
              <View
                style={{
                  width: 64,
                  height: 64,
                  borderRadius: 18,
                  backgroundColor: MOBILITY.well,
                  alignItems: "center",
                  justifyContent: "center",
                  marginBottom: 16,
                }}
              >
                <Ionicons name="book-outline" size={30} color={MOBILITY.ink} />
              </View>
              <Text
                style={{
                  fontFamily: POPPINS.semibold,
                  fontSize: 18,
                  lineHeight: 24,
                  color: MOBILITY.ink,
                  textAlign: "center",
                }}
              >
                {file?.name ?? "Documento"}
              </Text>
              <Text
                style={{
                  marginTop: 8,
                  marginBottom: 20,
                  fontFamily: POPPINS.regular,
                  fontSize: 14,
                  lineHeight: 20,
                  color: MOBILITY.muted,
                  textAlign: "center",
                }}
              >
                Se abre en el visor del teléfono para leerlo completo.
              </Text>
              {error !== null ? (
                <Text
                  style={{
                    marginBottom: 12,
                    fontFamily: POPPINS.medium,
                    fontSize: 13,
                    color: MOBILITY.danger,
                    textAlign: "center",
                  }}
                >
                  {error}
                </Text>
              ) : null}
              <AccountPrimaryButton label="Abrir PDF" onPress={() => void openPdf()} />
            </View>
          </View>
        )}
      </View>
    </Modal>
  );
}
