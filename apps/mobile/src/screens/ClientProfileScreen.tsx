import { Alert, Pressable, ScrollView, Text, View } from "react-native";
import { useAuthActions } from "@convex-dev/auth/react";
import { useQuery } from "convex/react";
import { api } from "@proyecto/backend";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import {
  AccountNavRow,
  AccountProfileHero,
  AccountScrollBody,
  AccountSectionCard,
  AccountSectionLabel,
  formatClientDisplayName,
} from "../components/client/ClientAccountUi";
import { LegalDocumentModal } from "../components/LegalDocumentModal";
import { PRIVACY_DOCUMENT, TERMS_DOCUMENT } from "@proyecto/legal";
import { appVersionLabel } from "../constants/appVersion";
import { PASSENGER_INICIO_FIGMA } from "../constants/passengerAuthFigma";
import { HERCOM_COLORS, MOBILITY, POPPINS } from "../constants/theme";
import { useState } from "react";

type ClientProfileScreenProps = {
  bottomInset?: number;
  onOpenMiInformacion: () => void;
  onOpenNotifications: () => void;
  onOpenSavedPlaces: () => void;
  onOpenEmergencyContacts: () => void;
};

function formatPhoneLine(raw: string | undefined | null): string | null {
  const value = raw?.trim() ?? "";
  if (value === "") {
    return null;
  }
  if (value.startsWith("+")) {
    return value;
  }
  return `+51 ${value}`;
}

function savedPlacesSubtitle(
  places: { kind: string; label?: string; address: string }[] | undefined,
): string {
  if (places === undefined) {
    return "Cargando…";
  }
  if (places.length === 0) {
    return "Agrega casa, trabajo y favoritos";
  }
  const labels = places.slice(0, 3).map((place) => {
    const custom = place.label?.trim();
    if (custom !== undefined && custom !== "") {
      return custom;
    }
    return place.kind === "home" ? "Casa" : place.address.split(",")[0]?.trim() ?? "Favorito";
  });
  return labels.join(", ");
}

/**
 * Pestaña Perfil — marco Figma `cuenta` / `perfil` (`2306:664`).
 * Mi información solo desde el lápiz del héroe.
 */
export function ClientProfileScreen({
  bottomInset = 0,
  onOpenMiInformacion,
  onOpenNotifications,
  onOpenSavedPlaces,
  onOpenEmergencyContacts,
}: ClientProfileScreenProps) {
  const insets = useSafeAreaInsets();
  const { signOut } = useAuthActions();
  const me = useQuery(api.users.getMe);
  const savedPlaces = useQuery(api.savedPlaces.listMine, {});
  const [legalDoc, setLegalDoc] = useState<"terms" | "privacy" | null>(null);

  const displayName =
    me !== undefined && me !== null
      ? formatClientDisplayName({
          firstName: me.firstName,
          firstLastName: me.firstLastName,
          secondLastName: me.secondLastName,
          fallback: me.name ?? me.email ?? undefined,
        })
      : "…";

  const photoUri =
    me?.selfieUrl !== undefined && me.selfieUrl !== null && me.selfieUrl !== ""
      ? me.selfieUrl
      : null;

  return (
    <View
      style={{
        flex: 1,
        backgroundColor: PASSENGER_INICIO_FIGMA.canvas,
        paddingTop: insets.top,
      }}
    >
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: bottomInset + 24 }}
      >
        <View style={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 4 }}>
          <Text
            style={{
              fontFamily: POPPINS.extrabold,
              fontSize: 28,
              lineHeight: 34,
              letterSpacing: -0.56,
              color: MOBILITY.ink,
            }}
          >
            Perfil
          </Text>
        </View>

        <AccountScrollBody bottomInset={0}>
          <View style={{ paddingTop: 12 }}>
            <AccountProfileHero
              displayName={displayName}
              firstName={me?.firstName}
              firstLastName={me?.firstLastName}
              email={me?.email ?? ""}
              phone={formatPhoneLine(me?.phone)}
              photoUri={photoUri}
              onEdit={onOpenMiInformacion}
            />
          </View>

          <AccountSectionLabel style={{ marginTop: 20 }}>Cuenta</AccountSectionLabel>
          <AccountSectionCard>
            <AccountNavRow
              icon="home-outline"
              title="Lugares guardados"
              subtitle={savedPlacesSubtitle(savedPlaces ?? undefined)}
              onPress={onOpenSavedPlaces}
            />
            <AccountNavRow
              icon="people-outline"
              title="Amigos registrados"
              subtitle="Próximamente"
              onPress={() =>
                Alert.alert(
                  "Próximamente",
                  "Muy pronto podrás ver aquí a las personas que invites a Hercom.",
                )
              }
              last
            />
          </AccountSectionCard>

          <AccountSectionLabel style={{ marginTop: 20 }}>Viaje</AccountSectionLabel>
          <AccountSectionCard>
            <AccountNavRow
              icon="call-outline"
              title="Contactos de emergencia"
              subtitle="Centro de seguridad"
              onPress={onOpenEmergencyContacts}
              last
            />
          </AccountSectionCard>

          <AccountSectionLabel style={{ marginTop: 20 }}>App</AccountSectionLabel>
          <AccountSectionCard>
            <AccountNavRow
              icon="notifications-outline"
              title="Notificaciones"
              onPress={onOpenNotifications}
            />
            <AccountNavRow
              icon="help-circle-outline"
              title="Términos de uso"
              onPress={() => setLegalDoc("terms")}
            />
            <AccountNavRow
              icon="lock-closed-outline"
              title="Política de Privacidad"
              onPress={() => setLegalDoc("privacy")}
              last
            />
          </AccountSectionCard>

          <View style={{ marginTop: 20 }}>
            <Pressable
              onPress={() => void signOut()}
              accessibilityRole="button"
              accessibilityLabel="Cerrar sesión"
              style={({ pressed }) => [
                {
                  minHeight: 50,
                  borderRadius: 16,
                  borderWidth: 1,
                  borderColor: MOBILITY.border,
                  backgroundColor: MOBILITY.surface,
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 8,
                  paddingHorizontal: 18,
                },
                pressed ? { opacity: 0.92 } : null,
              ]}
            >
              <Ionicons name="log-out-outline" size={18} color={MOBILITY.danger} />
              <Text
                style={{
                  fontFamily: POPPINS.bold,
                  fontSize: 15,
                  color: HERCOM_COLORS.danger,
                }}
              >
                Cerrar sesión
              </Text>
            </Pressable>
          </View>

          <Text
            style={{
              marginTop: 14,
              textAlign: "center",
              fontFamily: POPPINS.regular,
              fontSize: 12,
              color: MOBILITY.muted,
            }}
          >
            Versión {appVersionLabel()}
          </Text>
        </AccountScrollBody>
      </ScrollView>

      <LegalDocumentModal
        visible={legalDoc === "terms"}
        document={TERMS_DOCUMENT}
        title={TERMS_DOCUMENT.title}
        onClose={() => setLegalDoc(null)}
      />
      <LegalDocumentModal
        visible={legalDoc === "privacy"}
        document={PRIVACY_DOCUMENT}
        title={PRIVACY_DOCUMENT.title}
        onClose={() => setLegalDoc(null)}
      />
    </View>
  );
}