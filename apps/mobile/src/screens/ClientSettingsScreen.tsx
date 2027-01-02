import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useMutation, useQuery } from "convex/react";
import { api } from "@proyecto/backend";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { DriverModeButton } from "../components/DriverModeButton";
import {
  AccountScreenHeader,
  AccountScrollBody,
  formatClientDisplayName,
} from "../components/client/ClientAccountUi";
import { PASSENGER_INICIO_FIGMA } from "../constants/passengerAuthFigma";
import { HERCOM_COLORS, POPPINS } from "../constants/theme";
import { convexErrorMessage } from "../lib/convexErrorMessage";
import { uploadToConvex } from "../lib/driverRegistration";
import { promptProfilePhoto, useRecoveredLocalPhoto } from "../lib/pickProfilePhoto";
import { DeleteAccountScreen } from "./DeleteAccountScreen";

const UI = {
  canvas: "#F7F8FA",
  card: "#FFFFFF",
  border: "#E5E7EB",
  divider: "#F0F0F0",
  text: "#111827",
  muted: "#6B7280",
  danger: "#DC2626",
  radius: 18,
} as const;

type ClientSettingsScreenProps = {
  onBack: () => void;
};

/** Mi información — edición de datos (desde lápiz en Perfil). */
export function ClientSettingsScreen({ onBack }: ClientSettingsScreenProps) {
  const insets = useSafeAreaInsets();
  const me = useQuery(api.users.getMe);
  const generateUploadUrl = useMutation(api.users.generateUploadUrl);
  const submitIdentity = useMutation(api.users.submitIdentity);
  const [firstName, setFirstName] = useState("");
  const [firstLastName, setFirstLastName] = useState("");
  const [secondLastName, setSecondLastName] = useState("");
  const [dni, setDni] = useState("");
  const [selfieUri, setSelfieUri] = useState<string | null>(null);
  const [selfieMime, setSelfieMime] = useState("image/jpeg");
  const [hydrated, setHydrated] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [deletingAccount, setDeletingAccount] = useState(false);

  useRecoveredLocalPhoto("client-selfie", (photo) => {
    setSelfieUri(photo.uri);
    setSelfieMime(photo.mimeType);
  });

  const dniCheck = useQuery(
    api.users.getDniRegistration,
    dni.length === 8 ? { dni } : "skip",
  );

  useEffect(() => {
    if (me === undefined || me === null || hydrated) {
      return;
    }
    setFirstName(me.firstName ?? "");
    setFirstLastName(me.firstLastName ?? "");
    setSecondLastName(me.secondLastName ?? "");
    const savedDni = me.dni?.trim() ?? "";
    if (savedDni !== "") {
      setDni(savedDni);
    }
    setHydrated(true);
  }, [hydrated, me]);

  async function persistSelfie(uri: string, mimeType: string) {
    if (me === undefined || me === null) {
      return;
    }
    const dniValue =
      dni.length === 8 ? dni : (me.dni?.trim() ?? "");
    const namesOk =
      firstName.trim() !== "" &&
      firstLastName.trim() !== "" &&
      secondLastName.trim() !== "";
    if (dniValue.length !== 8 || !namesOk) {
      return;
    }
    if (dniCheck?.registered === true && dniCheck.isMine !== true) {
      return;
    }
    setUploadingPhoto(true);
    try {
      const selfieStorageId = await uploadToConvex(
        () => generateUploadUrl({}),
        uri,
        mimeType,
      );
      await submitIdentity({
        dni: dniValue,
        firstName: firstName.trim(),
        firstLastName: firstLastName.trim(),
        secondLastName: secondLastName.trim(),
        selfieStorageId,
      });
      setSelfieUri(null);
    } catch (uploadError) {
      setError(
        convexErrorMessage(uploadError, "No se pudo guardar la foto. Toca Guardar cambios."),
      );
    } finally {
      setUploadingPhoto(false);
    }
  }

  async function handleTakeSelfie() {
    setError(null);
    try {
      const picked = await promptProfilePhoto({ cameraType: "front", target: "client-selfie" });
      if (picked === null) {
        return;
      }
      setSelfieUri(picked.uri);
      setSelfieMime(picked.mimeType);
      void persistSelfie(picked.uri, picked.mimeType);
    } catch (pickError) {
      setError(pickError instanceof Error ? pickError.message : "No se pudo abrir la foto.");
    }
  }

  async function handleSave() {
    if (me === undefined || me === null) {
      return;
    }
    setSaving(true);
    setError(null);
    try {
      if (
        firstName.trim() === "" ||
        firstLastName.trim() === "" ||
        secondLastName.trim() === ""
      ) {
        setError("Completa nombres y apellidos.");
        return;
      }
      const dniValue = dni.length === 8 ? dni : (me.dni?.trim() ?? "");
      if (dniValue.length !== 8) {
        setError("El DNI debe tener 8 dígitos.");
        return;
      }
      if (dniCheck?.registered === true && dniCheck.isMine !== true) {
        setError("Este DNI ya está registrado.");
        return;
      }
      let selfieStorageId = me.selfieStorageId;
      if (selfieUri !== null) {
        selfieStorageId = await uploadToConvex(
          () => generateUploadUrl({}),
          selfieUri,
          selfieMime,
        );
      }
      if (selfieStorageId === undefined) {
        setError("Sube una foto para guardar.");
        return;
      }
      await submitIdentity({
        dni: dniValue,
        firstName: firstName.trim(),
        firstLastName: firstLastName.trim(),
        secondLastName: secondLastName.trim(),
        selfieStorageId,
      });
    } catch (saveError) {
      setError(convexErrorMessage(saveError, "No se pudieron guardar los cambios."));
    } finally {
      setSaving(false);
    }
  }

  if (deletingAccount) {
    return <DeleteAccountScreen onBack={() => setDeletingAccount(false)} />;
  }

  const preview = selfieUri ?? me?.selfieUrl ?? null;
  const email = me?.email ?? "";
  const displayForAvatar = formatClientDisplayName({
    firstName,
    firstLastName,
    secondLastName,
    fallback: me?.name ?? me?.email ?? "",
  });
  const initial = (displayForAvatar.trim()[0] ?? "H").toUpperCase();
  const showDniField = (me?.dni?.trim() ?? "") === "";

  return (
    <View
      style={[
        styles.screen,
        { paddingTop: insets.top, backgroundColor: PASSENGER_INICIO_FIGMA.canvas },
      ]}
    >
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <AccountScreenHeader title="Mi información" onBack={onBack} />
        {me === undefined || me === null ? (
          <ActivityIndicator color={HERCOM_COLORS.primary} style={{ marginTop: 32 }} />
        ) : (
          <ScrollView
            style={styles.flex}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ paddingBottom: insets.bottom + 20 }}
            showsVerticalScrollIndicator={false}
          >
            <AccountScrollBody bottomInset={0}>
            <View style={styles.avatarWrap}>
              {preview !== null && preview !== "" ? (
                <Image source={{ uri: preview }} style={styles.profileAvatar} />
              ) : (
                <View style={[styles.profileAvatar, styles.avatarFallback]}>
                  <Text style={styles.profileInitial}>{initial}</Text>
                </View>
              )}
              <Pressable
                style={styles.cameraButton}
                onPress={() => void handleTakeSelfie()}
                disabled={uploadingPhoto || saving}
                accessibilityRole="button"
                accessibilityLabel="Cambiar foto"
              >
                {uploadingPhoto ? (
                  <ActivityIndicator color={HERCOM_COLORS.white} size="small" />
                ) : (
                  <Ionicons name="camera" size={16} color={HERCOM_COLORS.white} />
                )}
              </Pressable>
            </View>

            <View style={styles.card}>
              <FieldRow label="Nombres" value={firstName} onChangeText={setFirstName} />
              <FieldRow
                label="Apellido paterno"
                value={firstLastName}
                onChangeText={setFirstLastName}
              />
              <FieldRow
                label="Apellido materno"
                value={secondLastName}
                onChangeText={setSecondLastName}
              />
              <FieldRow label="Correo" value={email} editable={false} last={!showDniField} />
              {showDniField ? (
                <FieldRow
                  label="DNI"
                  value={dni}
                  onChangeText={(value) =>
                    setDni(value.replace(/\D/g, "").slice(0, 8))
                  }
                  keyboardType="number-pad"
                  last
                />
              ) : null}
            </View>

            {error !== null ? <Text style={styles.error}>{error}</Text> : null}

            <Pressable
              style={styles.saveButton}
              onPress={() => void handleSave()}
              disabled={saving}
              accessibilityRole="button"
              accessibilityLabel="Guardar cambios"
            >
              {saving ? (
                <ActivityIndicator color={HERCOM_COLORS.white} />
              ) : (
                <Text style={styles.saveText}>Guardar cambios</Text>
              )}
            </Pressable>

            <View style={styles.driverSlot}>
              <DriverModeButton appearance="account" />
            </View>
            <Pressable
              onPress={() => setDeletingAccount(true)}
              accessibilityRole="button"
              accessibilityLabel="Eliminar cuenta"
              style={{ marginTop: 18, alignItems: "center", paddingVertical: 12 }}
            >
              <Text
                style={{
                  fontFamily: POPPINS.semibold,
                  fontSize: 15,
                  color: "#DC2626",
                }}
              >
                Eliminar cuenta
              </Text>
            </Pressable>

            </AccountScrollBody>
          </ScrollView>
        )}
      </KeyboardAvoidingView>
    </View>
  );
}

function FieldRow({
  label,
  value,
  onChangeText,
  editable = true,
  last = false,
  keyboardType = "default",
}: {
  label: string;
  value: string;
  onChangeText?: (value: string) => void;
  editable?: boolean;
  last?: boolean;
  keyboardType?: "default" | "phone-pad" | "number-pad";
}) {
  return (
    <View style={[styles.fieldRow, last ? null : styles.lineDivider]}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        editable={editable}
        keyboardType={keyboardType}
        placeholder="—"
        placeholderTextColor="#9CA3AF"
        style={[styles.fieldValue, editable ? null : styles.fieldValueLocked]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: UI.canvas,
  },
  flex: {
    flex: 1,
  },
  header: {
    height: 52,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 8,
  },
  headerSide: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: {
    flex: 1,
    textAlign: "center",
    fontFamily: POPPINS.semibold,
    fontSize: 17,
    color: UI.text,
  },
  profileScroll: {
    flexGrow: 1,
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  avatarWrap: {
    alignSelf: "center",
    marginBottom: 22,
    width: 112,
    height: 112,
  },
  profileAvatar: {
    width: 112,
    height: 112,
    borderRadius: 56,
    backgroundColor: "#E5E7EB",
  },
  avatarFallback: {
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: HERCOM_COLORS.primarySoft,
  },
  profileInitial: {
    fontFamily: POPPINS.bold,
    fontSize: 36,
    color: HERCOM_COLORS.primary,
  },
  cameraButton: {
    position: "absolute",
    right: 0,
    bottom: 0,
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: HERCOM_COLORS.primary,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 3,
    borderColor: UI.canvas,
  },
  card: {
    backgroundColor: UI.card,
    borderRadius: UI.radius,
    borderWidth: 1,
    borderColor: UI.border,
    overflow: "hidden",
  },
  fieldRow: {
    minHeight: 52,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 16,
  },
  lineDivider: {
    borderBottomWidth: 1,
    borderBottomColor: UI.divider,
  },
  fieldLabel: {
    fontFamily: POPPINS.regular,
    fontSize: 14,
    color: UI.muted,
    maxWidth: "42%",
  },
  fieldValue: {
    flex: 1,
    textAlign: "right",
    fontFamily: POPPINS.medium,
    fontSize: 14,
    color: UI.text,
    paddingVertical: 12,
  },
  fieldValueLocked: {
    color: UI.text,
  },
  error: {
    marginTop: 10,
    fontFamily: POPPINS.medium,
    fontSize: 13,
    color: UI.danger,
  },
  saveButton: {
    marginTop: 18,
    minHeight: 52,
    borderRadius: 16,
    backgroundColor: HERCOM_COLORS.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  saveText: {
    fontFamily: POPPINS.bold,
    fontSize: 16,
    color: HERCOM_COLORS.white,
  },
  driverSlot: {
    marginTop: "auto",
    paddingTop: 28,
  },
  profileLink: {
    minHeight: 52,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 16,
  },
  profileLinkLabel: {
    flex: 1,
    fontFamily: POPPINS.medium,
    fontSize: 15,
    color: UI.text,
  },
  logoutButton: {
    marginTop: 18,
    minHeight: 52,
    borderRadius: 16,
    backgroundColor: "#FEF2F2",
    borderWidth: 1,
    borderColor: "#FECACA",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  logoutText: {
    fontFamily: POPPINS.semibold,
    fontSize: 15,
    color: UI.danger,
  },
});