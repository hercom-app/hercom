import { useEffect, useRef, useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useMutation, useQuery } from "convex/react";
import { api } from "@proyecto/backend";
import { PRIVACY_DOCUMENT, TERMS_DOCUMENT } from "@proyecto/legal";
import * as SecureStore from "expo-secure-store";
import { LegalDocumentModal } from "../../components/LegalDocumentModal";
import { PASSENGER_SETUP_FIGMA as T } from "../../constants/passengerAuthFigma";
import { POPPINS } from "../../constants/theme";
import { convexErrorMessage } from "../../lib/convexErrorMessage";
import {
  SetupBackIcon,
  SetupCheckIcon,
  SetupMailIcon,
  SetupPhoneIcon,
} from "./setup/SetupFigmaIcons";

const AI_PREF_KEY = "hercom.clientAiPreferences";

type ClientSetupScreenProps = {
  onComplete: () => void;
  onBack: () => void;
};

function digitsOnly(value: string): string {
  return value.replace(/\D/g, "");
}

function formatPePhone(value: string): string {
  const digits = digitsOnly(value);
  const local = digits.startsWith("51") ? digits.slice(2) : digits;
  const nine = local.slice(0, 9);
  if (nine.length <= 3) {
    return nine;
  }
  if (nine.length <= 6) {
    return `${nine.slice(0, 3)} ${nine.slice(3)}`;
  }
  return `${nine.slice(0, 3)} ${nine.slice(3, 6)} ${nine.slice(6)}`;
}

function splitGoogleName(name: string): { firstName: string; firstLastName: string } {
  const parts = name.trim().split(/\s+/).filter((part) => part !== "");
  if (parts.length === 0) {
    return { firstName: "", firstLastName: "" };
  }
  if (parts.length === 1) {
    return { firstName: parts[0] ?? "", firstLastName: "" };
  }
  return {
    firstName: parts[0] ?? "",
    firstLastName: parts.slice(1).join(" "),
  };
}

export function ClientSetupScreen({ onComplete, onBack }: ClientSetupScreenProps) {
  const insets = useSafeAreaInsets();
  const me = useQuery(api.users.getMe);
  const completeSetup = useMutation(api.users.completeClientSetup);
  const updateProfile = useMutation(api.users.updateProfile);
  const [firstName, setFirstName] = useState("");
  const [firstLastName, setFirstLastName] = useState("");
  const [phone, setPhone] = useState("");
  const [aiPrefs, setAiPrefs] = useState(true);
  const [acceptedLegal, setAcceptedLegal] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [legalDoc, setLegalDoc] = useState<"terms" | "privacy" | null>(null);
  const hydratedFromProfile = useRef(false);

  const email = me?.email ?? "";

  useEffect(() => {
    if (me == null || hydratedFromProfile.current) {
      return;
    }
    hydratedFromProfile.current = true;
    const fromProfileFirst = me.firstName?.trim() ?? "";
    const fromProfileLast = me.firstLastName?.trim() ?? "";
    if (fromProfileFirst !== "" || fromProfileLast !== "") {
      setFirstName(fromProfileFirst);
      setFirstLastName(fromProfileLast);
    } else {
      const split = splitGoogleName(me.name ?? "");
      setFirstName(split.firstName);
      setFirstLastName(split.firstLastName);
    }
    const existingPhone = me.phone?.trim() ?? "";
    if (existingPhone !== "") {
      setPhone(formatPePhone(existingPhone));
    }
  }, [me]);

  async function handleSave() {
    if (submitting) {
      return;
    }
    if (firstName.trim() === "" || firstLastName.trim() === "") {
      setError("Completa tus nombres y apellido.");
      return;
    }
    const localPhone = digitsOnly(phone);
    const nine =
      localPhone.startsWith("51") && localPhone.length > 9
        ? localPhone.slice(2)
        : localPhone;
    if (nine.length !== 9) {
      setError("Ingresa un número de teléfono de 9 dígitos.");
      return;
    }
    if (!acceptedLegal) {
      setError("Acepta los Términos y la Política de Privacidad.");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await completeSetup({
        firstName: firstName.trim(),
        firstLastName: firstLastName.trim(),
      });
      await updateProfile({ phone: `+51 ${formatPePhone(nine)}` });
      await SecureStore.setItemAsync(AI_PREF_KEY, aiPrefs ? "1" : "0");
      onComplete();
    } catch (cause) {
      setError(convexErrorMessage(cause, "No pudimos guardar tus datos."));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={[styles.root, { backgroundColor: T.canvas }]}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <View style={{ height: insets.top, backgroundColor: T.canvas }} />
      <View style={styles.header}>
        <Pressable
          onPress={onBack}
          accessibilityRole="button"
          accessibilityLabel="Volver"
          style={styles.back}
        >
          <SetupBackIcon />
        </Pressable>
      </View>

      <ScrollView
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scroll}
      >
        <Text style={styles.title}>Cuéntanos acerca de ti</Text>
        <Text style={styles.subtitle}>
          Esto ayuda a los chóferes a comunicarse contigo
        </Text>

        <View style={styles.form}>
          <View style={styles.nameRow}>
            <View style={styles.nameCol}>
              <Text style={styles.label}>Nombres</Text>
              <TextInput
                value={firstName}
                onChangeText={setFirstName}
                placeholder="Nombres"
                placeholderTextColor="#B0B3B8"
                style={styles.input}
                autoCapitalize="words"
              />
            </View>
            <View style={styles.nameCol}>
              <Text style={styles.label}>Apellido</Text>
              <TextInput
                value={firstLastName}
                onChangeText={setFirstLastName}
                placeholder="Apellido"
                placeholderTextColor="#B0B3B8"
                style={styles.input}
                autoCapitalize="words"
              />
            </View>
          </View>

          <View>
            <Text style={styles.label}>Correo electrónico</Text>
            <View style={styles.iconField}>
              <SetupMailIcon />
              <Text style={styles.emailValue} numberOfLines={1}>
                {email}
              </Text>
            </View>
          </View>

          <View>
            <Text style={styles.label}>Número de Teléfono</Text>
            <View style={styles.iconField}>
              <SetupPhoneIcon />
              <Text style={styles.phonePrefix}>+51</Text>
              <TextInput
                value={phone}
                onChangeText={(value) => setPhone(formatPePhone(value))}
                placeholder="999 888 777"
                placeholderTextColor="#B0B3B8"
                keyboardType="phone-pad"
                style={styles.phoneInput}
              />
            </View>
          </View>

          <View style={styles.prefCard}>
            <View style={styles.prefText}>
              <Text style={styles.prefTitle}>
                Dejar que el agente virtual conozca mis preferencias
              </Text>
              <Text style={styles.prefBody}>
                Recuerda tus lugares favoritos. Puedes desactivar esta opción en
                cualquier momento desde tu perfil.
              </Text>
            </View>
            <Pressable
              onPress={() => setAiPrefs((value) => !value)}
              accessibilityRole="switch"
              accessibilityState={{ checked: aiPrefs }}
              style={[
                styles.switchTrack,
                { backgroundColor: aiPrefs ? T.switchOn : T.line },
              ]}
            >
              <View
                style={[
                  styles.switchThumb,
                  { alignSelf: aiPrefs ? "flex-end" : "flex-start" },
                ]}
              />
            </Pressable>
          </View>

          <Pressable
            onPress={() => setAcceptedLegal((value) => !value)}
            style={styles.legalRow}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: acceptedLegal }}
          >
            <View
              style={[
                styles.checkbox,
                acceptedLegal ? styles.checkboxOn : null,
              ]}
            >
              {acceptedLegal ? <SetupCheckIcon /> : null}
            </View>
            <Text style={styles.legalText}>
              Acepto los{" "}
              <Text
                style={styles.legalLink}
                onPress={() => setLegalDoc("terms")}
              >
                Términos
              </Text>
              {" y "}
              <Text
                style={styles.legalLink}
                onPress={() => setLegalDoc("privacy")}
              >
                Política de Privacidad
              </Text>
            </Text>
          </Pressable>

          {error !== null ? <Text style={styles.error}>{error}</Text> : null}
        </View>
      </ScrollView>

      <View
        style={[
          styles.footer,
          { paddingBottom: Math.max(insets.bottom, 16) + 8 },
        ]}
      >
        <Pressable
          onPress={() => void handleSave()}
          disabled={submitting}
          style={[styles.cta, submitting ? styles.ctaDisabled : null]}
          accessibilityRole="button"
          accessibilityLabel="Continuar"
        >
          <Text style={styles.ctaLabel}>
            {submitting ? "Guardando…" : "Continuar"}
          </Text>
        </Pressable>
      </View>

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
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  header: {
    height: T.headerHeight,
    paddingHorizontal: 16,
    justifyContent: "center",
  },
  back: {
    width: T.backSize,
    height: T.backSize,
    borderRadius: T.backRadius,
    backgroundColor: T.fieldFill,
    borderWidth: 1,
    borderColor: T.line,
    alignItems: "center",
    justifyContent: "center",
  },
  scroll: {
    paddingHorizontal: T.contentPadX,
    paddingTop: 8,
    paddingBottom: 24,
  },
  title: {
    fontFamily: POPPINS.extrabold,
    fontSize: T.titleSize,
    lineHeight: T.titleLineHeight,
    letterSpacing: T.titleTracking,
    color: T.ink,
  },
  subtitle: {
    marginTop: 8,
    fontFamily: POPPINS.regular,
    fontSize: T.subtitleSize,
    lineHeight: T.subtitleLineHeight,
    color: T.body,
  },
  form: {
    marginTop: 24,
    gap: T.fieldGap,
  },
  nameRow: {
    flexDirection: "row",
    gap: T.nameGap,
  },
  nameCol: {
    flex: 1,
  },
  label: {
    marginBottom: 6,
    fontFamily: POPPINS.bold,
    fontSize: T.labelSize,
    color: T.body,
  },
  input: {
    height: T.fieldHeight,
    borderRadius: T.fieldRadius,
    borderWidth: 1,
    borderColor: T.line,
    backgroundColor: T.fieldFill,
    paddingHorizontal: T.fieldPadX,
    fontFamily: POPPINS.semibold,
    fontSize: T.inputSize,
    color: T.ink,
  },
  iconField: {
    height: T.fieldHeight,
    borderRadius: T.fieldRadius,
    borderWidth: 1,
    borderColor: T.line,
    backgroundColor: T.fieldFill,
    paddingHorizontal: T.fieldPadX,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  emailValue: {
    flex: 1,
    fontFamily: POPPINS.semibold,
    fontSize: T.inputSize,
    color: T.ink,
  },
  phonePrefix: {
    fontFamily: POPPINS.semibold,
    fontSize: T.inputSize,
    color: T.ink,
  },
  phoneInput: {
    flex: 1,
    fontFamily: POPPINS.semibold,
    fontSize: T.inputSize,
    color: T.ink,
    paddingVertical: 0,
  },
  prefCard: {
    backgroundColor: T.fieldFill,
    borderWidth: 1,
    borderColor: T.line,
    borderRadius: T.cardRadius,
    padding: T.cardPad,
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },
  prefText: {
    flex: 1,
  },
  prefTitle: {
    fontFamily: POPPINS.bold,
    fontSize: 15,
    color: T.ink,
  },
  prefBody: {
    marginTop: 3,
    fontFamily: POPPINS.regular,
    fontSize: 12.5,
    lineHeight: 18,
    color: T.body,
  },
  switchTrack: {
    width: T.switchWidth,
    height: T.switchHeight,
    borderRadius: 15,
    padding: 3,
    justifyContent: "center",
  },
  switchThumb: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: T.switchThumb,
  },
  legalRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
  },
  checkbox: {
    width: T.checkboxSize,
    height: T.checkboxSize,
    borderRadius: 2,
    borderWidth: 1,
    borderColor: "#767676",
    backgroundColor: T.fieldFill,
    alignItems: "center",
    justifyContent: "center",
  },
  checkboxOn: {
    backgroundColor: T.ink,
    borderColor: T.ink,
  },
  legalText: {
    flex: 1,
    fontFamily: POPPINS.regular,
    fontSize: 13.5,
    lineHeight: 19,
    color: T.ink,
  },
  legalLink: {
    fontFamily: POPPINS.bold,
    textDecorationLine: "underline",
  },
  error: {
    fontFamily: POPPINS.medium,
    fontSize: 14,
    color: "#B42318",
  },
  footer: {
    backgroundColor: T.footerFill,
    borderTopWidth: 1,
    borderTopColor: T.line,
    paddingHorizontal: T.contentPadX,
    paddingTop: T.footerPadTop,
    shadowColor: "#0B0B0C",
    shadowOffset: { width: 0, height: -8 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 8,
  },
  cta: {
    height: T.ctaHeight,
    borderRadius: T.ctaRadius,
    backgroundColor: T.ctaFill,
    alignItems: "center",
    justifyContent: "center",
  },
  ctaDisabled: {
    opacity: 0.7,
  },
  ctaLabel: {
    fontFamily: POPPINS.bold,
    fontSize: T.ctaLabelSize,
    color: "#FFFFFF",
  },
});
