import { useCallback, useRef, useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { useAuthActions } from "@convex-dev/auth/react";
import { MobilityCtaButton } from "../../components/MobilityCtaButton";
import { SignInStepScaffold } from "../../components/signIn/SignInStepScaffold";
import { HERCOM_COLORS, MOBILITY, POPPINS } from "../../constants/theme";
import { convexErrorMessage } from "../../lib/convexErrorMessage";
import { HERCOM_EMAIL_OTP_ID, signInEmailErrorMessage } from "../../lib/signInEmail";

type SignInOtpScreenProps = {
  email: string;
  onBack: () => void;
};

export function SignInOtpScreen({ email, onBack }: SignInOtpScreenProps) {
  const { signIn } = useAuthActions();
  const [digits, setDigits] = useState(["", "", "", "", "", ""]);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const inputsRef = useRef<Array<TextInput | null>>([]);

  const code = digits.join("");

  const applyCode = useCallback((raw: string) => {
    const next = raw.replace(/\D/g, "").slice(0, 6).split("");
    while (next.length < 6) {
      next.push("");
    }
    setDigits(next);
    setError(null);
    const focusIndex = Math.min(next.findIndex((d) => d === ""), 5);
    if (raw.length > 0) {
      inputsRef.current[focusIndex]?.focus();
    }
  }, []);

  async function verify(targetCode: string) {
    if (submitting) {
      return;
    }
    if (targetCode.length !== 6) {
      setError("Escribe el código de 6 dígitos.");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await signIn(HERCOM_EMAIL_OTP_ID, { email, code: targetCode });
    } catch (cause) {
      setError(
        signInEmailErrorMessage(cause) ??
          convexErrorMessage(
            cause,
            "El código no es válido o ya caducó. Pide uno nuevo.",
          ),
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function resend() {
    setSubmitting(true);
    setError(null);
    try {
      await signIn(HERCOM_EMAIL_OTP_ID, { email });
    } catch (cause) {
      setError(
        signInEmailErrorMessage(cause) ??
          convexErrorMessage(cause, "No pudimos reenviar el código."),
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
          label="Continuar"
          onPress={() => void verify(code)}
          loading={submitting}
        />
      }
    >
      <Text style={styles.title}>Ingrese el código</Text>
      <Text style={styles.subtitle}>{`Enviado a ${email}`}</Text>

      <View style={styles.otpRow}>
        {digits.map((digit, index) => (
          <TextInput
            key={index}
            ref={(node) => {
              inputsRef.current[index] = node;
            }}
            value={digit}
            onChangeText={(value) => {
              const cleaned = value.replace(/\D/g, "");
              if (cleaned.length > 1) {
                applyCode(cleaned);
                return;
              }
              const next = [...digits];
              next[index] = cleaned;
              setDigits(next);
              setError(null);
              if (cleaned !== "" && index < 5) {
                inputsRef.current[index + 1]?.focus();
              }
              const joined = next.join("");
              if (joined.length === 6) {
                void verify(joined);
              }
            }}
            onKeyPress={({ nativeEvent }) => {
              if (nativeEvent.key === "Backspace" && digits[index] === "" && index > 0) {
                inputsRef.current[index - 1]?.focus();
              }
            }}
            keyboardType="number-pad"
            maxLength={1}
            style={[styles.otpCell, digit !== "" ? styles.otpCellFilled : null]}
            accessibilityLabel={`Dígito ${index + 1} del código`}
          />
        ))}
      </View>

      {error !== null ? <Text style={styles.error}>{error}</Text> : null}

      <Pressable
        onPress={() => void resend()}
        disabled={submitting}
        style={styles.linkButton}
        accessibilityRole="button"
      >
        <Text style={styles.linkText}>Enviar otro código</Text>
      </Pressable>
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
  otpRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 8,
    marginTop: 32,
  },
  otpCell: {
    flex: 1,
    maxWidth: 48,
    minHeight: 56,
    borderRadius: MOBILITY.radius.control,
    borderWidth: 1,
    borderColor: HERCOM_COLORS.border,
    backgroundColor: HERCOM_COLORS.surface,
    textAlign: "center",
    fontFamily: POPPINS.bold,
    fontSize: 24,
    color: HERCOM_COLORS.text,
  },
  otpCellFilled: {
    borderColor: HERCOM_COLORS.primary,
    backgroundColor: HERCOM_COLORS.primarySoft,
  },
  error: {
    marginTop: 16,
    fontFamily: POPPINS.medium,
    fontSize: 14,
    color: HERCOM_COLORS.danger,
    textAlign: "center",
  },
  linkButton: {
    marginTop: 20,
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  linkText: {
    fontFamily: POPPINS.medium,
    fontSize: MOBILITY.type.body,
    color: HERCOM_COLORS.primary,
  },
});