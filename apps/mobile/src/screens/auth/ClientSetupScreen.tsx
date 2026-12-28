import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useMutation, useQuery } from "convex/react";
import { api } from "@proyecto/backend";
import { AccountTextInput } from "../../components/client/ClientAccountUi";
import { MobilityCtaButton } from "../../components/MobilityCtaButton";
import { SignInStepScaffold } from "../../components/signIn/SignInStepScaffold";
import { HERCOM_COLORS, MOBILITY, POPPINS } from "../../constants/theme";
import { convexErrorMessage } from "../../lib/convexErrorMessage";

type ClientSetupScreenProps = {
  onComplete: () => void;
};

export function ClientSetupScreen({ onComplete }: ClientSetupScreenProps) {
  const me = useQuery(api.users.getMe);
  const completeSetup = useMutation(api.users.completeClientSetup);
  const [firstName, setFirstName] = useState("");
  const [firstLastName, setFirstLastName] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const email = me?.email ?? "";

  async function handleSave() {
    if (submitting) {
      return;
    }
    if (firstName.trim() === "" || firstLastName.trim() === "") {
      setError("Completa tus nombres y apellido.");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await completeSetup({
        firstName: firstName.trim(),
        firstLastName: firstLastName.trim(),
      });
      onComplete();
    } catch (cause) {
      setError(convexErrorMessage(cause, "No pudimos guardar tus datos."));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <SignInStepScaffold
      scroll
      footer={
        <MobilityCtaButton
          label="Continuar"
          onPress={() => void handleSave()}
          loading={submitting}
        />
      }
    >
      <Text style={styles.title}>Cuéntanos acerca de ti</Text>
      <Text style={styles.subtitle}>
        Esto ayuda a los choferes a comunicarse contigo.
      </Text>

      <View style={styles.fields}>
        <Field label="Nombres" value={firstName} onChangeText={setFirstName} />
        <Field label="Apellido" value={firstLastName} onChangeText={setFirstLastName} />
        <Field label="Correo electrónico" value={email} editable={false} />
      </View>

      {error !== null ? <Text style={styles.error}>{error}</Text> : null}
    </SignInStepScaffold>
  );
}

function Field({
  label,
  value,
  onChangeText,
  editable = true,
}: {
  label: string;
  value: string;
  onChangeText?: (value: string) => void;
  editable?: boolean;
}) {
  return (
    <View>
      <Text style={styles.fieldLabel}>{label}</Text>
      <AccountTextInput
        value={value}
        onChangeText={onChangeText}
        editable={editable}
        style={!editable ? styles.inputDisabled : undefined}
      />
    </View>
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
  fields: {
    marginTop: 28,
    gap: 16,
  },
  fieldLabel: {
    marginBottom: 8,
    fontFamily: POPPINS.medium,
    fontSize: 13,
    color: HERCOM_COLORS.textMuted,
  },
  inputDisabled: {
    color: HERCOM_COLORS.textMuted,
    backgroundColor: MOBILITY.well,
  },
  error: {
    marginTop: 16,
    fontFamily: POPPINS.medium,
    fontSize: 14,
    color: HERCOM_COLORS.danger,
    textAlign: "center",
  },
});