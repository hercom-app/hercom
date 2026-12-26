import { useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useAuthActions } from "@convex-dev/auth/react";
import { MobilityCtaButton } from "./MobilityCtaButton";
import { HERCOM_COLORS, POPPINS } from "../constants/theme";
import { convexErrorMessage } from "../lib/convexErrorMessage";
import {
  HERCOM_EMAIL_OTP_ID,
  normalizeSignInEmail,
  signInEmailErrorMessage,
} from "../lib/signInEmail";

type EmailSignInFormProps = {
  disabled?: boolean;
  onError: (message: string | null) => void;
  onStepChange?: (step: "email" | "code") => void;
};

/** Correo → código de 6 dígitos. El Gmail de Hercom manda el código. */
export function EmailSignInForm({
  disabled = false,
  onError,
  onStepChange,
}: EmailSignInFormProps) {
  const { signIn } = useAuthActions();
  const [step, setStep] = useState<"email" | "code">("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [pendingEmail, setPendingEmail] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function sendCode(targetEmail: string) {
    setSubmitting(true);
    onError(null);
    try {
      await signIn(HERCOM_EMAIL_OTP_ID, { email: targetEmail });
      setPendingEmail(targetEmail);
      setCode("");
      setStep("code");
      onStepChange?.("code");
    } catch (error) {
      onError(
        signInEmailErrorMessage(error) ??
          convexErrorMessage(error, "No pudimos enviar el código. Intenta de nuevo."),
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSendCode() {
    if (disabled || submitting) {
      return;
    }
    const normalized = normalizeSignInEmail(email);
    if (normalized === null) {
      onError("Escribe un correo válido.");
      return;
    }
    await sendCode(normalized);
  }

  async function handleVerify() {
    if (disabled || submitting || pendingEmail === null) {
      return;
    }
    const digits = code.replace(/\D/g, "");
    if (digits.length !== 6) {
      onError("Escribe el código de 6 dígitos.");
      return;
    }
    setSubmitting(true);
    onError(null);
    try {
      await signIn(HERCOM_EMAIL_OTP_ID, { email: pendingEmail, code: digits });
    } catch (error) {
      onError(
        signInEmailErrorMessage(error) ??
          convexErrorMessage(
            error,
            "El código no es válido o ya caducó. Pide uno nuevo.",
          ),
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (step === "code" && pendingEmail !== null) {
    return (
      <View>
        <Text style={styles.stepTitle}>Revisa tu correo</Text>
        <Text style={styles.stepBody}>
          Enviamos un código de 6 dígitos a {pendingEmail}
        </Text>
        <Text style={styles.label}>Código</Text>
        <TextInput
          value={code}
          onChangeText={(value) => {
            setCode(value.replace(/\D/g, "").slice(0, 6));
            onError(null);
          }}
          placeholder="000000"
          placeholderTextColor={HERCOM_COLORS.iconMuted}
          keyboardType="number-pad"
          textContentType="oneTimeCode"
          autoComplete="one-time-code"
          maxLength={6}
          editable={!disabled && !submitting}
          autoFocus
          style={styles.codeInput}
          accessibilityLabel="Código de 6 dígitos"
        />
        <MobilityCtaButton
          label="Entrar"
          onPress={() => void handleVerify()}
          loading={submitting}
          disabled={disabled}
        />
        <Pressable
          onPress={() => {
            if (pendingEmail !== null) {
              void sendCode(pendingEmail);
            }
          }}
          disabled={disabled || submitting}
          style={styles.linkButton}
          accessibilityRole="button"
        >
          {submitting ? (
            <ActivityIndicator color={HERCOM_COLORS.primary} />
          ) : (
            <Text style={styles.linkText}>Enviar otro código</Text>
          )}
        </Pressable>
        <Pressable
          onPress={() => {
            setStep("email");
            setCode("");
            onError(null);
            onStepChange?.("email");
          }}
          disabled={disabled || submitting}
          style={styles.linkButton}
          accessibilityRole="button"
        >
          <Text style={styles.linkText}>Usar otro correo</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View>
      <Text style={styles.label}>Correo</Text>
      <TextInput
        value={email}
        onChangeText={(value) => {
          setEmail(value);
          onError(null);
        }}
        placeholder="tu@correo.com"
        placeholderTextColor={HERCOM_COLORS.iconMuted}
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="email"
        textContentType="emailAddress"
        editable={!disabled && !submitting}
        onSubmitEditing={() => void handleSendCode()}
        style={styles.emailInput}
        accessibilityLabel="Correo"
      />
      <MobilityCtaButton
        label="Enviar código"
        onPress={() => void handleSendCode()}
        loading={submitting}
        disabled={disabled}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  label: {
    fontFamily: POPPINS.medium,
    fontSize: 13,
    color: HERCOM_COLORS.textMuted,
    marginBottom: 8,
  },
  emailInput: {
    minHeight: 56,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: HERCOM_COLORS.border,
    backgroundColor: HERCOM_COLORS.surface,
    paddingHorizontal: 16,
    marginBottom: 12,
    fontFamily: POPPINS.regular,
    fontSize: 16,
    color: HERCOM_COLORS.text,
  },
  codeInput: {
    minHeight: 56,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: HERCOM_COLORS.border,
    backgroundColor: HERCOM_COLORS.primarySoft,
    paddingHorizontal: 16,
    marginBottom: 12,
    fontFamily: POPPINS.bold,
    fontSize: 28,
    letterSpacing: 10,
    textAlign: "center",
    color: HERCOM_COLORS.text,
  },
  stepTitle: {
    fontFamily: POPPINS.bold,
    fontSize: 22,
    lineHeight: 28,
    color: HERCOM_COLORS.text,
    textAlign: "center",
    marginBottom: 8,
  },
  stepBody: {
    fontFamily: POPPINS.regular,
    fontSize: 15,
    lineHeight: 22,
    color: HERCOM_COLORS.textMuted,
    textAlign: "center",
    marginBottom: 20,
  },
  linkButton: {
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 4,
  },
  linkText: {
    fontFamily: POPPINS.medium,
    fontSize: 15,
    color: HERCOM_COLORS.primary,
  },
});
