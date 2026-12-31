import { useState } from "react";
import {
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { EmailSignInForm } from "../components/EmailSignInForm";
import { GoogleSignInButton } from "../components/GoogleSignInButton";
import { LegalDocumentModal } from "../components/LegalDocumentModal";
import { SignInScreenBackground } from "../components/SignInScreenBackground";
import { PRIVACY_DOCUMENT, TERMS_DOCUMENT } from "@proyecto/legal";
import {
  PASSENGER_INICIO_FIGMA as T,
  scalePassengerAuth,
} from "../constants/passengerAuthFigma";
import { POPPINS } from "../constants/theme";
import { appVersionLabel } from "../constants/appVersion";
import { InicioMailIcon } from "./auth/inicio/InicioMailIcon";

const LOGO = require("../../assets/images/auth/inicio/hercom.png");

type SignInScreenProps = {
  /** Pantallas Correo y OTP aparte (Figma inicio de sesión). */
  externalEmailFlow?: boolean;
  onContinueWithEmail?: () => void;
};

/** Inicio de sesión — layout 1:1 respecto al frame Figma `2160:397`. */
export function SignInScreen({
  externalEmailFlow = false,
  onContinueWithEmail,
}: SignInScreenProps) {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const s = (n: number) => scalePassengerAuth(n, width);
  const [error, setError] = useState<string | null>(null);
  const [legalDoc, setLegalDoc] = useState<"terms" | "privacy" | null>(null);
  const [emailStep, setEmailStep] = useState<"email" | "code">("email");

  const bandHeight = height * T.bandRatio;
  const logoWidth = s(T.logoWidth);
  const logoHeight = s(T.logoHeight);
  const logoTop = bandHeight * T.logoBandTopRatio;
  const cardTop = bandHeight - s(T.cardOverlap);

  return (
    <View style={styles.root}>
      <SignInScreenBackground />

      <View
        style={{
          position: "absolute",
          top: logoTop,
          left: (width - logoWidth) / 2,
          width: logoWidth,
          height: logoHeight,
          borderRadius: s(24),
          backgroundColor: "#FFFFFF",
          alignItems: "center",
          justifyContent: "center",
        }}
        accessibilityLabel="Hercom"
      >
        <Image
          source={LOGO}
          style={{
            width: logoWidth * 0.78,
            height: logoHeight * 0.78,
          }}
          resizeMode="contain"
          accessibilityIgnoresInvertColors
        />
      </View>

      <KeyboardAvoidingView
        style={styles.content}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[
            styles.scrollContent,
            { paddingBottom: Math.max(insets.bottom, s(T.legalBottom)) + s(56) },
          ]}
        >
          <View style={{ height: cardTop }} />

          <View
            style={[
              styles.card,
              {
                marginHorizontal: s(T.cardX),
                minHeight: s(T.cardMinHeight),
                borderRadius: s(T.cardRadius),
                paddingHorizontal: s(T.cardPadX),
                paddingTop: s(T.cardPadTop),
                paddingBottom: s(T.cardPadBottom),
              },
            ]}
          >
            <Text
              style={{
                fontFamily: POPPINS.semibold,
                fontSize: s(T.titleSize),
                color: T.ink,
                textAlign: "center",
              }}
            >
              Cuidamos de ti y de tu familia
            </Text>
            <Text
              style={{
                marginTop: s(T.cardGap),
                marginBottom: s(T.subtitlePadBottom),
                fontFamily: POPPINS.regular,
                fontSize: s(T.subtitleSize),
                lineHeight: s(T.subtitleLineHeight),
                color: T.body,
                textAlign: "center",
              }}
            >
              {"Un chofer para remplazo cuando más lo\nnecesites"}
            </Text>

            {externalEmailFlow ? (
              <>
                <GoogleSignInButton
                  variant="figmaInicio"
                  label="Continuar con Google"
                  onError={(message) => setError(message)}
                />
                <Pressable
                  onPress={() => onContinueWithEmail?.()}
                  accessibilityRole="button"
                  accessibilityLabel="Continuar con Correo"
                  style={{
                    marginTop: s(T.buttonStackGap),
                    height: s(T.buttonHeight),
                    borderRadius: s(T.buttonRadius),
                    borderWidth: 1,
                    borderColor: T.emailBorder,
                    backgroundColor: "#FFFFFF",
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: s(T.emailGap),
                  }}
                >
                  <InicioMailIcon />
                  <Text
                    style={{
                      fontFamily: POPPINS.bold,
                      fontSize: s(T.googleLabelSize),
                      color: T.emailBorder,
                    }}
                  >
                    Continuar con Correo
                  </Text>
                </Pressable>
              </>
            ) : (
              <>
                <EmailSignInForm onError={setError} onStepChange={setEmailStep} />
                {emailStep === "email" ? (
                  <View style={{ marginTop: s(T.buttonStackGap) }}>
                    <GoogleSignInButton
                      variant="figmaInicio"
                      label="Continuar con Google"
                      onError={(message) => setError(message)}
                    />
                  </View>
                ) : null}
              </>
            )}
          </View>

          {error !== null && (
            <Text
              style={{
                marginTop: s(12),
                marginHorizontal: s(T.cardX),
                fontFamily: POPPINS.medium,
                fontSize: s(14),
                color: "#C2272D",
                textAlign: "center",
              }}
            >
              {error}
            </Text>
          )}
        </ScrollView>
      </KeyboardAvoidingView>

      <View
        pointerEvents="box-none"
        style={[
          styles.legalFooter,
          {
            paddingHorizontal: s(T.legalX),
            paddingBottom: Math.max(insets.bottom, s(T.legalBottom)),
          },
        ]}
      >
        <Text
          style={{
            fontFamily: POPPINS.regular,
            fontSize: s(11),
            lineHeight: s(14),
            color: T.legal,
            textAlign: "center",
            marginBottom: s(6),
          }}
        >
          {appVersionLabel()}
        </Text>
        <Text
          style={{
            fontFamily: POPPINS.regular,
            fontSize: s(T.legalSize),
            lineHeight: s(T.legalLineHeight),
            color: T.legal,
            textAlign: "center",
          }}
        >
          Al unirte a nuestra aplicación, aceptas nuestros{" "}
          <Text style={styles.legalLink} onPress={() => setLegalDoc("terms")}>
            Términos de Uso
          </Text>
          {" y "}
          <Text style={styles.legalLink} onPress={() => setLegalDoc("privacy")}>
            Política de Privacidad
          </Text>
          .
        </Text>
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
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: T.bottom,
  },
  content: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
  },
  card: {
    backgroundColor: "#FFFFFF",
    shadowColor: "#0F172A",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.14,
    shadowRadius: 8,
    elevation: 6,
  },
  legalFooter: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
  },
  legalLink: {
    fontFamily: POPPINS.medium,
    color: T.ink,
    textDecorationLine: "underline",
  },
});
