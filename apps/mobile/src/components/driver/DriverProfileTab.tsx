import { useEffect, useState } from "react";
import { ActivityIndicator, Alert, Image, Pressable, ScrollView, Text, View } from "react-native";
import { ModeSwitchConfirmSheet } from "../ModeSwitchConfirmSheet";
import { Ionicons } from "@expo/vector-icons";
import { useAuthActions } from "@convex-dev/auth/react";
import { useMutation, useQuery } from "convex/react";
import { api } from "@proyecto/backend";
import type { Doc } from "@proyecto/backend/dataModel";
import { DriverMyData } from "../DriverMyData";
import { LegalDocumentModal } from "../LegalDocumentModal";
import {
  AccountDangerNavRow,
  AccountNavRow,
  AccountScrollBody,
  AccountScreenHeader,
  AccountSectionCard,
  AccountSectionLabel,
  CLIENT_ACCOUNT_CANVAS,
  formatClientDisplayName,
  formatClientGivenName,
} from "../client/ClientAccountUi";
import { useDriverTopInset } from "./DriverShellInset";
import { useAppMode } from "../../contexts/AppModeContext";
import { MOBILITY, POPPINS, RADIUS } from "../../constants/theme";
import { uploadToConvex } from "../../lib/driverRegistration";
import { convexErrorMessage } from "../../lib/convexErrorMessage";
import { DeleteAccountScreen } from "../../screens/DeleteAccountScreen";
import { promptProfilePhoto, useRecoveredLocalPhoto, type PickedProfilePhoto } from "../../lib/pickProfilePhoto";
import {
  PRIVACY_DOCUMENT,
  TERMS_DOCUMENT,
  type LegalDocument,
} from "@proyecto/legal";

type DriverProfileTabProps = {
  driver: Doc<"drivers">;
  userName: string;
  avatarUrl?: string | null;
  section: "menu" | "datos";
  onSectionChange: (section: "menu" | "datos") => void;
  onOpenSupport: () => void;
  onOpenEmergency: () => void;
};

/** Pestaña Perfil chofer — héroe compacto + edición con lápiz (MOBILITY). */
export function DriverProfileTab({
  driver,
  userName,
  avatarUrl,
  section,
  onSectionChange,
  onOpenSupport,
  onOpenEmergency,
}: DriverProfileTabProps) {
  const topInset = useDriverTopInset();
  const { signOut } = useAuthActions();
  const { setMode } = useAppMode();
  const me = useQuery(api.users.getMe);
  const [signingOut, setSigningOut] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);
  const publicCard = useQuery(api.drivers.getMyPublicCard);
  const generateUploadUrl = useMutation(api.users.generateUploadUrl);
  const updateCard = useMutation(api.drivers.updateMyPublicCard);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const menuPhoto =
    publicCard?.photoUrl != null && publicCard.photoUrl !== ""
      ? publicCard.photoUrl
      : avatarUrl != null && avatarUrl !== ""
        ? avatarUrl
        : null;
  const accountEmail = me?.email?.trim() ?? "";
  const phone = me?.phone?.trim() ?? "";
  const [switching, setSwitching] = useState(false);
  const [modeSwitchOpen, setModeSwitchOpen] = useState(false);
  const [legal, setLegal] = useState<LegalDocument | null>(null);
  const [recoveredPhoto, setRecoveredPhoto] = useState<PickedProfilePhoto | null>(null);

  useRecoveredLocalPhoto("driver-menu-photo", setRecoveredPhoto);

  useEffect(() => {
    if (recoveredPhoto === null || publicCard === undefined) {
      return;
    }
    const photo = recoveredPhoto;
    setRecoveredPhoto(null);
    setUploadingPhoto(true);
    void (async () => {
      try {
        const publicPhotoStorageId = await uploadToConvex(
          generateUploadUrl,
          photo.uri,
          photo.mimeType,
        );
        await updateCard({
          aboutMe: publicCard?.aboutMe ?? "",
          publicPhotoStorageId,
        });
      } catch (error) {
        Alert.alert(
          "No se pudo subir la foto",
          convexErrorMessage(error, "Inténtalo de nuevo."),
        );
      } finally {
        setUploadingPhoto(false);
      }
    })();
  }, [recoveredPhoto, publicCard, generateUploadUrl, updateCard]);

  const displayName =
    me !== undefined && me !== null
      ? formatClientDisplayName({
          firstName: me.firstName,
          firstLastName: me.firstLastName,
          secondLastName: me.secondLastName,
          fallback: userName || me.name || me.email || undefined,
        })
      : userName.trim() !== ""
        ? userName
        : "Chofer Hercom";

  const menuName =
    me !== undefined && me !== null
      ? formatClientGivenName({
          firstName: me.firstName,
          fallback: userName || me.name || me.email || undefined,
        })
      : userName.trim() !== ""
        ? formatClientGivenName({ fallback: userName })
        : "Chofer Hercom";

  const initials = menuName
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0] ?? "")
    .join("")
    .toUpperCase();

  async function chooseMenuPhoto() {
    if (uploadingPhoto || publicCard === undefined) {
      return;
    }
    try {
      const picked = await promptProfilePhoto({ target: "driver-menu-photo" });
      if (picked === null) {
        return;
      }
      setUploadingPhoto(true);
      const publicPhotoStorageId = await uploadToConvex(
        generateUploadUrl,
        picked.uri,
        picked.mimeType,
      );
      await updateCard({
        aboutMe: publicCard?.aboutMe ?? "",
        publicPhotoStorageId,
      });
    } catch (error) {
      Alert.alert(
        "No se pudo subir la foto",
        convexErrorMessage(error, "Inténtalo de nuevo."),
      );
    } finally {
      setUploadingPhoto(false);
    }
  }

  if (deletingAccount) {
    return <DeleteAccountScreen onBack={() => setDeletingAccount(false)} />;
  }

  if (section === "datos") {
    return (
      <View style={{ flex: 1, backgroundColor: CLIENT_ACCOUNT_CANVAS, paddingTop: topInset }}>
        <AccountScreenHeader
          title="Mis datos"
          onBack={() => onSectionChange("menu")}
        />
        <View style={{ flex: 1 }}>
          <DriverMyData
            driver={driver}
            fallbackName={displayName}
            email={accountEmail === "" ? null : accountEmail}
            phone={phone === "" ? null : phone}
          />
        </View>
      </View>
    );
  }

  async function handleSignOut() {
    if (signingOut) {
      return;
    }
    setSigningOut(true);
    try {
      await signOut();
    } catch (error) {
      setSigningOut(false);
      Alert.alert(
        "No se cerró la sesión",
        error instanceof Error ? error.message : "Inténtalo de nuevo.",
      );
    }
  }

  return (
    <View style={{ flex: 1, backgroundColor: CLIENT_ACCOUNT_CANVAS, paddingTop: topInset }}>
      <AccountScreenHeader title="Perfil" />
      <ScrollView
        style={{ flex: 1 }}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 16 }}
      >
        <AccountScrollBody bottomInset={0}>
          <View
            style={{
              borderRadius: RADIUS.card,
              borderWidth: 1,
              borderColor: MOBILITY.border,
              backgroundColor: MOBILITY.surface,
              padding: 16,
              marginBottom: 8,
            }}
          >
            <View style={{ flexDirection: "row", alignItems: "center", gap: 14 }}>
              <Pressable
                onPress={() => void chooseMenuPhoto()}
                disabled={uploadingPhoto}
                accessibilityRole="button"
                accessibilityLabel="Subir foto desde la cámara o la galería"
                style={{ width: 60, height: 60 }}
              >
                {menuPhoto !== null ? (
                  <Image
                    source={{ uri: menuPhoto }}
                    style={{
                      width: 60,
                      height: 60,
                      borderRadius: 30,
                      backgroundColor: MOBILITY.well,
                    }}
                  />
                ) : (
                  <View
                    style={{
                      width: 60,
                      height: 60,
                      borderRadius: 30,
                      backgroundColor: MOBILITY.accent,
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <Text
                      style={{
                        fontFamily: POPPINS.bold,
                        fontSize: 21,
                        color: MOBILITY.accentInk,
                      }}
                    >
                      {initials !== "" ? initials : "H"}
                    </Text>
                  </View>
                )}
                <View
                  pointerEvents="none"
                  style={{
                    position: "absolute",
                    right: -2,
                    bottom: -2,
                    width: 26,
                    height: 26,
                    borderRadius: 13,
                    backgroundColor: MOBILITY.surface,
                    borderWidth: 1,
                    borderColor: MOBILITY.border,
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  {uploadingPhoto ? (
                    <ActivityIndicator size="small" color={MOBILITY.ink} />
                  ) : (
                    <Ionicons name="camera" size={14} color={MOBILITY.ink} />
                  )}
                </View>
              </Pressable>
              <View style={{ flex: 1, minWidth: 0, gap: 6 }}>
                <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 8 }}>
                  <Text
                    style={{
                      flex: 1,
                      fontFamily: POPPINS.bold,
                      fontSize: 18,
                      lineHeight: 23,
                      color: MOBILITY.ink,
                    }}
                    numberOfLines={3}
                  >
                    {menuName}
                  </Text>
                  <Pressable
                    onPress={() => onSectionChange("datos")}
                    accessibilityRole="button"
                    accessibilityLabel="Editar mis datos"
                    hitSlop={10}
                    style={{
                      width: 36,
                      height: 36,
                      borderRadius: 12,
                      backgroundColor: MOBILITY.well,
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <Ionicons name="pencil" size={17} color={MOBILITY.ink} />
                  </Pressable>
                </View>
                {accountEmail !== "" ? (
                  <Text
                    style={{
                      fontFamily: POPPINS.regular,
                      fontSize: 13,
                      color: MOBILITY.muted,
                    }}
                    numberOfLines={1}
                  >
                    {accountEmail}
                  </Text>
                ) : null}
                {phone !== "" ? (
                  <Text
                    style={{
                      fontFamily: POPPINS.regular,
                      fontSize: 13,
                      color: MOBILITY.muted,
                    }}
                    numberOfLines={1}
                  >
                    {phone}
                  </Text>
                ) : null}
              </View>
            </View>
          </View>

          <AccountSectionLabel>Cuenta</AccountSectionLabel>
          <AccountSectionCard>
            <AccountNavRow
              icon="chatbubble-ellipses-outline"
              title="Soporte"
              subtitle="Chat con Hercom"
              onPress={onOpenSupport}
            />
            <AccountNavRow
              icon="warning-outline"
              title="Emergencia"
              subtitle="Policía, bomberos y atención médica"
              onPress={onOpenEmergency}
              last
            />
          </AccountSectionCard>

          <AccountSectionLabel>Legal</AccountSectionLabel>
          <AccountSectionCard>
            <AccountNavRow
              icon="document-text-outline"
              title="Términos de uso"
              onPress={() => setLegal(TERMS_DOCUMENT)}
            />
            <AccountNavRow
              icon="shield-outline"
              title="Política de privacidad"
              onPress={() => setLegal(PRIVACY_DOCUMENT)}
            />
            <AccountNavRow
              icon="swap-horizontal-outline"
              title={switching ? "Cambiando…" : "Cambiar a modo cliente"}
              subtitle="Pide un chofer con tu misma cuenta"
              onPress={() => setModeSwitchOpen(true)}
            />
            <AccountDangerNavRow
              title="Cerrar sesión"
              onPress={() => void handleSignOut()}
            />
            <AccountDangerNavRow
              title="Eliminar cuenta"
              onPress={() => setDeletingAccount(true)}
              last
            />
          </AccountSectionCard>
        </AccountScrollBody>
      </ScrollView>
      <LegalDocumentModal
        visible={legal !== null}
        document={legal ?? undefined}
        title={legal?.title ?? ""}
        onClose={() => setLegal(null)}
      />
      <ModeSwitchConfirmSheet
        visible={modeSwitchOpen}
        target="client"
        loading={switching}
        onCancel={() => {
          if (!switching) {
            setModeSwitchOpen(false);
          }
        }}
        onConfirm={() => {
          setSwitching(true);
          void setMode("client")
            .finally(() => {
              setSwitching(false);
              setModeSwitchOpen(false);
            });
        }}
      />
    </View>
  );
}