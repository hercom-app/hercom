import {
  Image,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  PASSENGER_AUTH_FIGMA,
  scalePassengerAuth,
} from "../../../constants/passengerAuthFigma";
import { POPPINS } from "../../../constants/theme";

const ILLUSTRATION = require("../../../../assets/images/onboarding/onboard-1-illus.png");

type Onboard1FigmaSlideProps = {
  onSkip: () => void;
  onNext: () => void;
};

/** Onboard 1 — layout 1:1 respecto al frame Figma `1:963` (escala ancho / 390). */
export function Onboard1FigmaSlide({ onSkip, onNext }: Onboard1FigmaSlideProps) {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const s = (n: number) => scalePassengerAuth(n, width);

  const heroTop =
    insets.top + s(PASSENGER_AUTH_FIGMA.skipY - 50);

  return (
    <View
      style={[
        styles.root,
        {
          width,
          backgroundColor: PASSENGER_AUTH_FIGMA.canvas,
          paddingBottom: insets.bottom,
        },
      ]}
    >
      <Pressable
        onPress={onSkip}
        hitSlop={12}
        style={{
          position: "absolute",
          right: s(PASSENGER_AUTH_FIGMA.designWidth - 316 - 68),
          top: insets.top + s(PASSENGER_AUTH_FIGMA.skipY - 50),
          paddingHorizontal: s(12),
          paddingVertical: s(11),
          zIndex: 2,
        }}
        accessibilityRole="button"
        accessibilityLabel="Omitir introducción"
      >
        <Text
          style={{
            fontFamily: POPPINS.bold,
            fontSize: s(PASSENGER_AUTH_FIGMA.skipLabelSize),
            color: PASSENGER_AUTH_FIGMA.ink,
          }}
        >
          Omitir
        </Text>
      </Pressable>

      <View
        style={{
          marginLeft: s(PASSENGER_AUTH_FIGMA.heroX),
          marginTop: heroTop,
          width: s(PASSENGER_AUTH_FIGMA.heroWidth),
          height: s(PASSENGER_AUTH_FIGMA.heroHeight),
          borderRadius: s(PASSENGER_AUTH_FIGMA.heroRadius),
          backgroundColor: PASSENGER_AUTH_FIGMA.heroFill,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Image
          source={ILLUSTRATION}
          style={{
            width: s(PASSENGER_AUTH_FIGMA.heroImageSize),
            height: s(PASSENGER_AUTH_FIGMA.heroImageSize),
          }}
          resizeMode="contain"
          accessibilityIgnoresInvertColors
        />
      </View>

      <View
        style={{
          marginLeft: s(PASSENGER_AUTH_FIGMA.contentX),
          marginTop: s(30),
          width: s(PASSENGER_AUTH_FIGMA.contentWidth),
        }}
      >
        <View style={[styles.dotsRow, { gap: s(PASSENGER_AUTH_FIGMA.dotGap) }]}>
          <View
            style={{
              width: s(PASSENGER_AUTH_FIGMA.dotActiveWidth),
              height: s(PASSENGER_AUTH_FIGMA.dotActiveHeight),
              borderRadius: s(4),
              backgroundColor: PASSENGER_AUTH_FIGMA.dotActive,
            }}
          />
          <View
            style={{
              width: s(PASSENGER_AUTH_FIGMA.dotInactiveSize),
              height: s(PASSENGER_AUTH_FIGMA.dotInactiveSize),
              borderRadius: s(4),
              backgroundColor: PASSENGER_AUTH_FIGMA.dotInactive,
            }}
          />
          <View
            style={{
              width: s(PASSENGER_AUTH_FIGMA.dotInactiveSize),
              height: s(PASSENGER_AUTH_FIGMA.dotInactiveSize),
              borderRadius: s(4),
              backgroundColor: PASSENGER_AUTH_FIGMA.dotInactive,
            }}
          />
        </View>

        <Text
          style={{
            marginTop: s(PASSENGER_AUTH_FIGMA.titlePaddingTop),
            fontFamily: POPPINS.extrabold,
            fontSize: s(PASSENGER_AUTH_FIGMA.titleSize),
            lineHeight: s(PASSENGER_AUTH_FIGMA.titleLineHeight),
            letterSpacing: PASSENGER_AUTH_FIGMA.titleTracking,
            color: PASSENGER_AUTH_FIGMA.ink,
          }}
        >
          Tomar y manejar no es una anécdota
        </Text>

        <Text
          style={{
            marginTop: s(PASSENGER_AUTH_FIGMA.bodyPaddingTop),
            fontFamily: POPPINS.regular,
            fontSize: s(PASSENGER_AUTH_FIGMA.bodySize),
            lineHeight: s(PASSENGER_AUTH_FIGMA.bodyLineHeight),
            color: PASSENGER_AUTH_FIGMA.body,
          }}
        >
          Si vas a beber no tomes el volante. Un chofer para remplazo te llevará de
          regreso con tu familia en la comodidad de tu propio vehículo.
        </Text>
      </View>

      <View style={{ flex: 1 }} />

      <Pressable
        onPress={onNext}
        style={{
          marginHorizontal: s(PASSENGER_AUTH_FIGMA.ctaX),
          marginBottom: s(PASSENGER_AUTH_FIGMA.designHeight - PASSENGER_AUTH_FIGMA.ctaY - PASSENGER_AUTH_FIGMA.ctaHeight),
          height: s(PASSENGER_AUTH_FIGMA.ctaHeight),
          borderRadius: s(PASSENGER_AUTH_FIGMA.ctaRadius),
          backgroundColor: PASSENGER_AUTH_FIGMA.ctaFill,
          alignItems: "center",
          justifyContent: "center",
        }}
        accessibilityRole="button"
        accessibilityLabel="Siguiente"
      >
        <Text
          style={{
            fontFamily: POPPINS.bold,
            fontSize: s(PASSENGER_AUTH_FIGMA.ctaLabelSize),
            color: PASSENGER_AUTH_FIGMA.ctaOnDark,
          }}
        >
          Siguiente
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  dotsRow: {
    flexDirection: "row",
    alignItems: "center",
  },
});