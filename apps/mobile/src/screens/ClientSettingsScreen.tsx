import { useEffect, useState, type ReactNode } from "react";
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { useAuthActions } from "@convex-dev/auth/react";
import { useMutation, useQuery } from "convex/react";
import { api } from "@proyecto/backend";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { DriverModeButton } from "../components/DriverModeButton";
import { LegalDocumentModal } from "../components/LegalDocumentModal";
import { formatClientDisplayName } from "../components/client/ClientAccountUi";
import { useAppTheme } from "../contexts/ThemeContext";
import { HERCOM_COLORS, POPPINS } from "../constants/theme";
import { convexErrorMessage } from "../lib/convexErrorMessage";
import { uploadToConvex } from "../lib/driverRegistration";
import {
  loadNotificationsPaused,
  setNotificationsPaused,
} from "../lib/notificationsPause";
import { PRIVACY_DOCUMENT, TERMS_DOCUMENT } from "@proyecto/legal";

const UI = {
  canvas: "#F7F8FA",
  card: "#FFFFFF",
  border: "#E5E7EB",
  divider: "#F0F0F0",
  text: "#111827",
  muted: "#6B7280",
  switchOff: "#D1D5DB",
  danger: "#DC2626",
  dangerSoft: "#FEF2F2",
  radius: 18,
} as const;

type ClientSettingsScreenProps = {
  onBack: () => void;
  onOpenFaq: () => void;
};

function splitFullName(
  value: string,
  previous: { firstName: string; firstLastName: string; secondLastName: string },
) {
  const parts = value.trim().split(/\s+/).filter((part) => part !== "");
  if (parts.length >= 3) {
    return {
      firstName: parts.slice(0, -2).join(" "),
      firstLastName: parts[parts.length - 2] ?? "",
      secondLastName: parts[parts.length - 1] ?? "",
    };
  }
  if (parts.length === 2) {
    return {
      firstName: parts[0] ?? "",
      firstLastName: parts[1] ?? "",
      secondLastName: previous.secondLastName,
    };
  }
  return {
    firstName: parts[0] ?? previous.firstName,
    firstLastName: previous.firstLastName,
    secondLastName: previous.secondLastName,
  };
}

function ScreenHeader({ title, onBack }: { title: string; onBack: () => void }) {
  return (
    <View style={styles.header}>
      <Pressable
        onPress={onBack}
        accessibilityRole="button"
        accessibilityLabel="Volver"
        style={styles.headerSide}
      >
        <Ionicons name="chevron-back" size={26} color={UI.text} />
      </Pressable>
      <Text style={styles.headerTitle}>{title}</Text>
      <View style={styles.headerSide} />
    </View>
  );
}

export function ClientSettingsScreen({ onBack, onOpenFaq }: ClientSettingsScreenProps) {
  const insets = useSafeAreaInsets();
  const me = useQuery(api.users.getMe);
  const { scheme, setScheme } = useAppTheme();
  const { signOut } = useAuthActions();
  const [view, setView] = useState<"menu" | "profile">("menu");
  const [paused, setPaused] = useState(false);
  const [legal, setLegal] = useState<"terms" | "privacy" | null>(null);

  useEffect(() => {
    void loadNotificationsPaused().then(setPaused);
  }, []);

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      {view === "menu" ? (
        <SettingsMenu
          name={
            me === undefined || me === null
              ? "Tu nombre"
              : formatClientDisplayName({
                  firstName: me.firstName,
                  firstLastName: me.firstLastName,
                  secondLastName: me.secondLastName,
                  fallback: me.name ?? me.email ?? undefined,
                })
          }
          handle={usernameFromEmail(me?.email)}
          avatarUri={me?.selfieUrl}
          paused={paused}
          darkMode={scheme === "dark"}
          bottomInset={insets.bottom}
          onBack={onBack}
          onOpenProfile={() => setView("profile")}
          onPause={async (value) => {
            setPaused(value);
            await setNotificationsPaused(value);
          }}
          onDarkMode={(value) => void setScheme(value ? "dark" : "light")}
          onOpenFaq={onOpenFaq}
          onOpenTerms={() => setLegal("terms")}
          onOpenPrivacy={() => setLegal("privacy")}
          onSignOut={() => void signOut()}
        />
      ) : (
        <ProfileEditor bottomInset={insets.bottom} onBack={() => setView("menu")} />
      )}

      <LegalDocumentModal
        visible={legal === "terms"}
        document={TERMS_DOCUMENT}
        title={TERMS_DOCUMENT.title}
        onClose={() => setLegal(null)}
      />
      <LegalDocumentModal
        visible={legal === "privacy"}
        document={PRIVACY_DOCUMENT}
        title={PRIVACY_DOCUMENT.title}
        onClose={() => setLegal(null)}
      />
    </View>
  );
}

function usernameFromEmail(email: string | null | undefined): string {
  const local = email?.split("@")[0]?.trim() ?? "";
  return local !== "" ? `@${local}` : "";
}

function SettingsMenu({
  name,
  handle,
  avatarUri,
  paused,
  darkMode,
  bottomInset,
  onBack,
  onOpenProfile,
  onPause,
  onDarkMode,
  onOpenFaq,
  onOpenTerms,
  onOpenPrivacy,
  onSignOut,
}: {
  name: string;
  handle: string;
  avatarUri?: string | null;
  paused: boolean;
  darkMode: boolean;
  bottomInset: number;
  onBack: () => void;
  onOpenProfile: () => void;
  onPause: (value: boolean) => void;
  onDarkMode: (value: boolean) => void;
  onOpenFaq: () => void;
  onOpenTerms: () => void;
  onOpenPrivacy: () => void;
  onSignOut: () => void;
}) {
  const initial = (name.trim()[0] ?? "H").toUpperCase();
  return (
    <View style={styles.flex}>
      <ScreenHeader title="Configuración" onBack={onBack} />
      <ScrollView
        style={styles.flex}
        contentContainerStyle={styles.menuScroll}
        showsVerticalScrollIndicator={false}
      >
        <Pressable style={styles.card} onPress={onOpenProfile} accessibilityRole="button">
          <View style={styles.profileRow}>
            {avatarUri !== undefined && avatarUri !== null && avatarUri !== "" ? (
              <Image source={{ uri: avatarUri }} style={styles.menuAvatar} />
            ) : (
              <View style={[styles.menuAvatar, styles.avatarFallback]}>
                <Text style={styles.avatarInitial}>{initial}</Text>
              </View>
            )}
            <View style={styles.profileText}>
              <Text style={styles.profileName} numberOfLines={1}>
                {name}
              </Text>
              {handle !== "" ? (
                <Text style={styles.profileHandle} numberOfLines={1}>
                  {handle}
                </Text>
              ) : null}
            </View>
            <Ionicons name="chevron-forward" size={18} color="#9CA3AF" />
          </View>
        </Pressable>

        <View style={styles.card}>
          <MenuLine
            icon="notifications-off-outline"
            label="Pausar notificaciones"
            trailing={
              <Switch
                value={paused}
                onValueChange={onPause}
                trackColor={{ false: UI.switchOff, true: HERCOM_COLORS.primary }}
                thumbColor={HERCOM_COLORS.white}
                ios_backgroundColor={UI.switchOff}
              />
            }
          />
          <MenuLine icon="options-outline" label="Ajustes generales" />
        </View>

        <View style={styles.card}>
          <MenuLine
            icon="moon-outline"
            label="Modo oscuro"
            trailing={
              <Switch
                value={darkMode}
                onValueChange={onDarkMode}
                trackColor={{ false: UI.switchOff, true: HERCOM_COLORS.primary }}
                thumbColor={HERCOM_COLORS.white}
                ios_backgroundColor={UI.switchOff}
              />
            }
          />
          <MenuLine icon="language-outline" label="Idioma" />
          <MenuLine icon="people-outline" label="Mis contactos" last />
        </View>

        <View style={styles.card}>
          <MenuLine icon="help-circle-outline" label="Preguntas frecuentes" onPress={onOpenFaq} />
          <MenuLine icon="information-circle-outline" label="Términos de servicio" onPress={onOpenTerms} />
          <MenuLine
            icon="document-text-outline"
            label="Política de usuario"
            onPress={onOpenPrivacy}
            last
          />
        </View>
      </ScrollView>

      <View style={[styles.logoutWrap, { paddingBottom: bottomInset + 12 }]}>
        <Pressable
          style={styles.logoutButton}
          onPress={onSignOut}
          accessibilityRole="button"
          accessibilityLabel="Cerrar sesión"
        >
          <Ionicons name="log-out-outline" size={18} color={UI.danger} />
          <Text style={styles.logoutText}>Cerrar sesión</Text>
        </Pressable>
      </View>
    </View>
  );
}

function MenuLine({
  icon,
  label,
  onPress,
  last = false,
  trailing,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  onPress?: () => void;
  last?: boolean;
  trailing?: ReactNode;
}) {
  const content = (
    <View style={[styles.line, last ? null : styles.lineDivider]}>
      <Ionicons name={icon} size={20} color={UI.text} />
      <Text style={styles.lineLabel}>{label}</Text>
      {trailing ?? <Ionicons name="chevron-forward" size={18} color="#9CA3AF" />}
    </View>
  );
  if (onPress === undefined) {
    return content;
  }
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label}>
      {content}
    </Pressable>
  );
}

function ProfileEditor({
  onBack,
  bottomInset,
}: {
  onBack: () => void;
  bottomInset: number;
}) {
  const me = useQuery(api.users.getMe);
  const generateUploadUrl = useMutation(api.users.generateUploadUrl);
  const submitIdentity = useMutation(api.users.submitIdentity);
  const updateProfile = useMutation(api.users.updateProfile);
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [selfieUri, setSelfieUri] = useState<string | null>(null);
  const [selfieMime, setSelfieMime] = useState("image/jpeg");
  const [hydrated, setHydrated] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (me === undefined || me === null || hydrated) {
      return;
    }
    setFullName(
      formatClientDisplayName({
        firstName: me.firstName,
        firstLastName: me.firstLastName,
        secondLastName: me.secondLastName,
        fallback: me.name ?? "",
      }),
    );
    setPhone(me.phone ?? "");
    setHydrated(true);
  }, [hydrated, me]);

  async function handleTakeSelfie() {
    setError(null);
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      setError("Necesitamos la cámara para la foto.");
      return;
    }
    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ["images"],
      cameraType: ImagePicker.CameraType.front,
      quality: 0.85,
      allowsEditing: false,
    });
    if (result.canceled || result.assets[0] === undefined) {
      return;
    }
    setSelfieUri(result.assets[0].uri);
    setSelfieMime(result.assets[0].mimeType ?? "image/jpeg");
  }

  async function handleSave() {
    if (me === undefined || me === null) {
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await updateProfile({ phone: phone.trim() });
      const previousName = formatClientDisplayName({
        firstName: me.firstName,
        firstLastName: me.firstLastName,
        secondLastName: me.secondLastName,
        fallback: me.name ?? "",
      });
      const nameChanged = fullName.trim() !== previousName.trim();
      const photoChanged = selfieUri !== null;
      if (!nameChanged && !photoChanged) {
        return;
      }
      const dni = me.dni?.trim() ?? "";
      if (dni.length !== 8) {
        setError("El teléfono se guardó. Nombre y foto requieren un DNI de 8 dígitos ya registrado.");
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
        setError("Toma una foto para guardar tu nombre.");
        return;
      }
      const parts = splitFullName(fullName, {
        firstName: me.firstName ?? "",
        firstLastName: me.firstLastName ?? "",
        secondLastName: me.secondLastName ?? "",
      });
      await submitIdentity({
        dni,
        firstName: parts.firstName,
        firstLastName: parts.firstLastName,
        secondLastName: parts.secondLastName,
        selfieStorageId,
      });
    } catch (saveError) {
      setError(convexErrorMessage(saveError, "No se pudieron guardar los cambios."));
    } finally {
      setSaving(false);
    }
  }

  const preview = selfieUri ?? me?.selfieUrl ?? null;
  const email = me?.email ?? "";
  const username = usernameFromEmail(email);
  const initial = (fullName.trim()[0] ?? "H").toUpperCase();

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScreenHeader title="Mi información" onBack={onBack} />
      {me === undefined || me === null ? (
        <ActivityIndicator color={HERCOM_COLORS.primary} style={{ marginTop: 32 }} />
      ) : (
        <ScrollView
          style={styles.flex}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[styles.profileScroll, { paddingBottom: bottomInset + 20 }]}
          showsVerticalScrollIndicator={false}
        >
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
              accessibilityRole="button"
              accessibilityLabel="Cambiar foto"
            >
              <Ionicons name="camera" size={16} color={HERCOM_COLORS.white} />
            </Pressable>
          </View>

          <View style={styles.card}>
            <FieldRow label="Nombre completo" value={fullName} onChangeText={setFullName} />
            <FieldRow label="Teléfono" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
            <FieldRow label="Correo electrónico" value={email} editable={false} />
            <FieldRow label="Usuario" value={username} editable={false} last />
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
        </ScrollView>
      )}
    </KeyboardAvoidingView>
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
  keyboardType?: "default" | "phone-pad" | "email-address";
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
  menuScroll: {
    paddingHorizontal: 16,
    paddingTop: 8,
    gap: 14,
    paddingBottom: 16,
  },
  card: {
    backgroundColor: UI.card,
    borderRadius: UI.radius,
    borderWidth: 1,
    borderColor: UI.border,
    overflow: "hidden",
  },
  profileRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 14,
  },
  menuAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "#E5E7EB",
  },
  avatarFallback: {
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: HERCOM_COLORS.primarySoft,
  },
  avatarInitial: {
    fontFamily: POPPINS.bold,
    fontSize: 18,
    color: HERCOM_COLORS.primary,
  },
  profileText: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  profileName: {
    fontFamily: POPPINS.semibold,
    fontSize: 16,
    color: UI.text,
  },
  profileHandle: {
    fontFamily: POPPINS.regular,
    fontSize: 13,
    color: UI.muted,
  },
  line: {
    minHeight: 54,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 16,
  },
  lineDivider: {
    borderBottomWidth: 1,
    borderBottomColor: UI.divider,
  },
  lineLabel: {
    flex: 1,
    fontFamily: POPPINS.medium,
    fontSize: 15,
    color: UI.text,
  },
  logoutWrap: {
    paddingHorizontal: 16,
    paddingTop: 8,
  },
  logoutButton: {
    minHeight: 52,
    borderRadius: 16,
    backgroundColor: UI.dangerSoft,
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
  fieldRow: {
    minHeight: 52,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 16,
  },
  fieldLabel: {
    fontFamily: POPPINS.regular,
    fontSize: 14,
    color: UI.muted,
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
});
