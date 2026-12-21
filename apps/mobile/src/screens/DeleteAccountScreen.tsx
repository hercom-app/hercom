import { useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuthActions } from "@convex-dev/auth/react";
import { useMutation, useQuery } from "convex/react";
import { api } from "@proyecto/backend";
import { Ionicons } from "@expo/vector-icons";
import { HERCOM_COLORS, MOBILITY, POPPINS } from "../constants/theme";
import { convexErrorMessage } from "../lib/convexErrorMessage";
import { SupportChatScreen } from "./SupportChatScreen";

type DeleteAccountScreenProps = {
  onBack: () => void;
};

function walletSupportDraft(balance: number): string {
  return `Quiero eliminar mi cuenta. Mi billetera tiene saldo S/ ${balance.toFixed(2)} de comisión prepaga. Pido el cierre y la devolución de ese saldo, y después eliminar la cuenta.`;
}

/** Confirmación para borrar la cuenta de cliente o chofer. */
export function DeleteAccountScreen({ onBack }: DeleteAccountScreenProps) {
  const insets = useSafeAreaInsets();
  const { signOut } = useAuthActions();
  const me = useQuery(api.users.getMe);
  const wallet = useQuery(
    api.driverWallets.getMine,
    me?.role === "driver" ? {} : "skip",
  );
  const deleteMyAccount = useMutation(api.accountDeletion.deleteMyAccount);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [supportOpen, setSupportOpen] = useState(false);

  const walletBalance = wallet?.balance ?? 0;
  const walletBlocksDelete = me?.role === "driver" && walletBalance !== 0;
  const ready = me !== undefined && (me?.role !== "driver" || wallet !== undefined);

  async function handleDelete() {
    if (busy || walletBlocksDelete) {
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await deleteMyAccount({});
      await signOut();
    } catch (deleteError) {
      setBusy(false);
      setError(convexErrorMessage(deleteError, "No se pudo eliminar la cuenta."));
    }
  }

  if (supportOpen) {
    return (
      <View style={{ flex: 1, backgroundColor: HERCOM_COLORS.canvas, paddingTop: insets.top }}>
        <View
          style={{
            height: 52,
            flexDirection: "row",
            alignItems: "center",
            paddingHorizontal: 8,
          }}
        >
          <Pressable
            onPress={() => setSupportOpen(false)}
            accessibilityRole="button"
            accessibilityLabel="Volver"
            style={{ width: 44, height: 44, alignItems: "center", justifyContent: "center" }}
          >
            <Ionicons name="chevron-back" size={26} color={HERCOM_COLORS.text} />
          </Pressable>
          <Text
            style={{
              flex: 1,
              textAlign: "center",
              fontFamily: POPPINS.semibold,
              fontSize: 17,
              color: HERCOM_COLORS.text,
            }}
          >
            Soporte
          </Text>
          <View style={{ width: 44 }} />
        </View>
        <SupportChatScreen embedded initialDraft={walletSupportDraft(walletBalance)} />
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: HERCOM_COLORS.canvas, paddingTop: insets.top }}>
      <View
        style={{
          height: 52,
          flexDirection: "row",
          alignItems: "center",
          paddingHorizontal: 8,
        }}
      >
        <Pressable
          onPress={onBack}
          accessibilityRole="button"
          accessibilityLabel="Volver"
          style={{ width: 44, height: 44, alignItems: "center", justifyContent: "center" }}
        >
          <Ionicons name="chevron-back" size={26} color={HERCOM_COLORS.text} />
        </Pressable>
        <Text
          style={{
            flex: 1,
            textAlign: "center",
            fontFamily: POPPINS.semibold,
            fontSize: 17,
            color: HERCOM_COLORS.text,
          }}
        >
          Eliminar cuenta
        </Text>
        <View style={{ width: 44 }} />
      </View>
      {!ready ? (
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
          <ActivityIndicator color={HERCOM_COLORS.primary} />
        </View>
      ) : (
      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: insets.bottom + 28 }}>
        <Text
          style={{
            marginTop: 12,
            fontFamily: POPPINS.regular,
            fontSize: 15,
            lineHeight: 22,
            color: HERCOM_COLORS.text,
          }}
        >
          Se cierra tu acceso y se borran tus datos de perfil, fotos, lugares
          guardados y chats de soporte. Los viajes ya hechos se conservan sin tu
          nombre ni tu teléfono, por el plazo legal. Las llamadas por internet
          no se graban ni se guardan. Si hay un viaje activo, primero hay que
          terminarlo o cancelarlo.
        </Text>
        {walletBlocksDelete ? (
          <Text
            style={{
              marginTop: 12,
              fontFamily: POPPINS.regular,
              fontSize: 15,
              lineHeight: 22,
              color: HERCOM_COLORS.text,
            }}
          >
            Tu billetera tiene saldo. Pide el cierre en soporte. Cuando el saldo
            quede en cero, vuelve aquí y elimina la cuenta.
          </Text>
        ) : null}
        <Text
          style={{
            marginTop: 12,
            fontFamily: POPPINS.regular,
            fontSize: 15,
            lineHeight: 22,
            color: HERCOM_COLORS.textMuted,
          }}
        >
          También puedes pedirlo en https://www.hercom.pe/eliminar-cuenta
        </Text>
        {error !== null ? (
          <Text
            style={{
              marginTop: 14,
              fontFamily: POPPINS.medium,
              fontSize: 14,
              lineHeight: 20,
              color: MOBILITY.danger,
            }}
          >
            {error}
          </Text>
        ) : null}
        {walletBlocksDelete ? (
          <Pressable
            onPress={() => setSupportOpen(true)}
            accessibilityRole="button"
            accessibilityLabel="Pedir cierre de billetera"
            style={{
              marginTop: 24,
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
                fontSize: 16,
                color: HERCOM_COLORS.white,
              }}
            >
              Pedir cierre de billetera
            </Text>
          </Pressable>
        ) : (
          <Pressable
            onPress={() => void handleDelete()}
            disabled={busy}
            accessibilityRole="button"
            accessibilityLabel="Eliminar mi cuenta"
            style={{
              marginTop: 24,
              height: 52,
              borderRadius: MOBILITY.radius.control,
              backgroundColor: MOBILITY.danger,
              alignItems: "center",
              justifyContent: "center",
              opacity: busy ? 0.7 : 1,
            }}
          >
            {busy ? (
              <ActivityIndicator color={HERCOM_COLORS.white} />
            ) : (
              <Text
                style={{
                  fontFamily: POPPINS.bold,
                  fontSize: 16,
                  color: HERCOM_COLORS.white,
                }}
              >
                Eliminar mi cuenta
              </Text>
            )}
          </Pressable>
        )}
        <Pressable
          onPress={onBack}
          disabled={busy}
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
      </ScrollView>
      )}
    </View>
  );
}
