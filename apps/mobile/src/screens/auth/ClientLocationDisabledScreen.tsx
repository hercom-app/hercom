import { Linking, Pressable, StyleSheet, Text, View } from "react-native";
import { MobilityCtaButton } from "../../components/MobilityCtaButton";
import { SignInStepScaffold } from "../../components/signIn/SignInStepScaffold";
import { HERCOM_COLORS, MOBILITY, POPPINS } from "../../constants/theme";

type ClientLocationDisabledScreenProps = {
  onContinue: () => void;
};

export function ClientLocationDisabledScreen({ onContinue }: ClientLocationDisabledScreenProps) {
  return (
    <SignInStepScaffold
      footer={
        <View style={styles.footerStack}>
          <MobilityCtaButton
            label="Abrir ajustes"
            onPress={() => {
              void Linking.openSettings();
            }}
          />
          <Pressable
            onPress={onContinue}
            style={styles.secondaryButton}
            accessibilityRole="button"
          >
            <Text style={styles.secondaryText}>Continuar al inicio</Text>
          </Pressable>
        </View>
      }
    >
      <Text style={styles.title}>Ubicación desactivada</Text>
      <Text style={styles.subtitle}>Configura para poder continuar por favor</Text>
      <View style={styles.hintBox}>
        <Text style={styles.hint}>
          {`Para activarlo:\nAplicaciones › Hercom › Ubicación ›\nMientras se usa la aplicación.`}
        </Text>
      </View>
    </SignInStepScaffold>
  );
}

const styles = StyleSheet.create({
  title: {
    fontFamily: POPPINS.bold,
    fontSize: 26,
    lineHeight: 32,
    color: HERCOM_COLORS.text,
  },
  subtitle: {
    marginTop: 12,
    fontFamily: POPPINS.regular,
    fontSize: MOBILITY.type.bodyLg,
    lineHeight: 24,
    color: HERCOM_COLORS.textSecondary,
  },
  hintBox: {
    marginTop: 24,
    padding: 16,
    borderRadius: MOBILITY.radius.control,
    backgroundColor: HERCOM_COLORS.surface,
    borderWidth: 1,
    borderColor: HERCOM_COLORS.border,
  },
  hint: {
    fontFamily: POPPINS.regular,
    fontSize: MOBILITY.type.caption,
    lineHeight: 20,
    color: HERCOM_COLORS.textSecondary,
  },
  footerStack: {
    gap: 12,
  },
  secondaryButton: {
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  secondaryText: {
    fontFamily: POPPINS.medium,
    fontSize: MOBILITY.type.body,
    color: HERCOM_COLORS.primary,
  },
});