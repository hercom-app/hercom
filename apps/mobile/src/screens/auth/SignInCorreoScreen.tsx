import { useState } from "react";
import { StyleSheet, Text, TextInput, View } from "react-native";
import { useAuthActions } from "@convex-dev/auth/react";
import { MobilityCtaButton } from "../../components/MobilityCtaButton";
import { SignInStepScaffold } from "../../components/signIn/SignInStepScaffold";
import { HERCOM_COLORS, MOBILITY, POPPINS } from "../../constants/theme";
import { convexErrorMessage } from "../../lib/convexErrorMessage";
import {
  HERCOM_EMAIL_OTP_ID,
  normalizeSignInEmail,
  signInEmailErrorMessage,
} from "../../lib/signInEmail";

type SignInCorreoScreenProps = {
  onBack: () => void;
  onCodeSent: (email: string) => void;
};

export function SignInCorreoScreen({ onBack, onCodeSent }: SignInCorreoScreenProps) {
  const { signIn } = useAuthActions();
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSend() {
    if (submitting) {
      return;
    }
    const normalized = normalizeSignInEmail(email);
    if (normalized === null) {
      setError("Escribe un correo válido.");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await signIn(HERCOM_EMAIL_OTP_ID, { email: normalized });
      onCodeSent(normalized);
    } catch (cause) {
      setError(
        signInEmailErrorMessage(cause) ??
          convexErrorMessage(cause, "No pudimos enviar el código. Intenta de nuevo."),
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <SignInStepScaffold
      onBack={onBack}
      footer={
        <MobilityCtaButton
          label="Enviar código"
          onPress={() => void handleSend()}
          loading={submitting}
        />
      }
    >
      <Text style={styles.title}>¿Cuál es tu correo?</Text>
      <Text style={styles.subtitle}>
        Vamos a enviarte un código de 6 dígitos a tu correo.
      </Text>
      <Text style={styles.label}>Correo electrónico</Text>
      <TextInput
        value={email}
        onChangeText={(value) => {
          setEmail(value);
          setError(null);
        }}
        placeholder="tu@correo.com"
        placeholderTextColor={HERCOM_COLORS.iconMuted}
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="email"
        textContentType="emailAddress"
        editable={!submitting}
        onSubmitEditing={() => void handleSend()}
        style={styles.input}
        accessibilityLabel="Correo electrónico"
      />
      {error !== null ? <Text style={styles.error}>{error}</Text> : null}
      <View style={{ height: 24 }} />
    </SignInStepScaffold>
  );
}

const styles = StyleSheet.create({
  title: {
    fontFamily: POPPINS.bold,
    fontSize: MOBILITY.type.headline,
    lineHeight: 34,
    color: HERCOM_COLORS.text,
  },
  subtitle: {
    marginTop: 12,
    fontFamily: POPPINS.regular,
    fontSize: MOBILITY.type.bodyLg,
    lineHeight: 24,
    color: HERCOM_COLORS.textSecondary,
  },
  label: {
    marginTop: 28,
    marginBottom: 8,
    fontFamily: POPPINS.medium,
    fontSize: 13,
    color: HERCOM_COLORS.textMuted,
  },
  input: {
    minHeight: 56,
    borderRadius: MOBILITY.radius.control,
    borderWidth: 1,
    borderColor: HERCOM_COLORS.border,
    backgroundColor: HERCOM_COLORS.surface,
    paddingHorizontal: 16,
    fontFamily: POPPINS.regular,
    fontSize: MOBILITY.type.bodyLg,
    color: HERCOM_COLORS.text,
  },
  error: {
    marginTop: 12,
    fontFamily: POPPINS.medium,
    fontSize: 14,
    color: HERCOM_COLORS.danger,
    textAlign: "center",
  },
});