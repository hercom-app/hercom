import type { ReactNode } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { MobilityHeader } from "../mobility/MobilityHeader";
import { HERCOM_COLORS, MOBILITY } from "../../constants/theme";

type SignInStepScaffoldProps = {
  children: ReactNode;
  footer?: ReactNode;
  onBack?: () => void;
  scroll?: boolean;
};

/** Lienzo Mobility para Correo, OTP, Setup y permisos (como Figma inicio de sesión). */
export function SignInStepScaffold({
  children,
  footer,
  onBack,
  scroll = true,
}: SignInStepScaffoldProps) {
  const insets = useSafeAreaInsets();

  const body = scroll ? (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
      contentContainerStyle={styles.scrollContent}
    >
      {children}
    </ScrollView>
  ) : (
    <View style={styles.scrollContent}>{children}</View>
  );

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      {onBack !== undefined ? (
        <MobilityHeader title="" onBack={onBack} backgroundColor={MOBILITY.canvas} />
      ) : (
        <View style={{ height: insets.top }} />
      )}
      <View style={styles.main}>{body}</View>
      {footer !== undefined ? (
        <View
          style={[
            styles.footer,
            { paddingBottom: Math.max(insets.bottom, 12) + 8 },
          ]}
        >
          {footer}
        </View>
      ) : null}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: MOBILITY.canvas,
  },
  main: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: MOBILITY.space.screen,
    paddingTop: 8,
  },
  footer: {
    paddingHorizontal: MOBILITY.space.screen,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: HERCOM_COLORS.border,
    backgroundColor: MOBILITY.canvas,
  },
});