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

const ILLUSTRATION = require("../../../../assets/images/onboarding/onboard-3-illus.png");

type Onboard3FigmaSlideProps = {
  onSkip: () => void;
  onNext: () => void;
};

/** Onboard 3 — layout 1:1 respecto al frame Figma `1:1994` (escala ancho / 390). */
export function Onboard3FigmaSlide({ onSkip, onNext }: Onboard3FigmaSlideProps) {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const s = (n: number) => scalePassengerAuth(n, width);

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
      <View
        style={{
          paddingTop: insets.top + s(8),
          paddingHorizontal: s(20),
          alignItems: "flex-end",
        }}
      >
        <Pressable
          onPress={onSkip}
          hitSlop={12}
          style={{
            minHeight: s(44),
            paddingHorizontal: s(8),
            justifyContent: "center",
          }}
          accessibilityRole="button"
          accessibilityLabel="Omitir introducción"
        >
          <Text
            style={{
              fontFamily: POPPINS.semibold,
              fontSize: s(PASSENGER_AUTH_FIGMA.skipLabelSize),
              color: PASSENGER_AUTH_FIGMA.body,
            }}
          >
            Omitir
          </Text>
        </Pressable>
      </View>

      <View
        style={{
          marginLeft: s(PASSENGER_AUTH_FIGMA.heroX),
          marginTop: s(8),
          width: s(PASSENGER_AUTH_FIGMA.heroWidth),
          height: s(PASSENGER_AUTH_FIGMA.heroHeight),
          borderRadius: s(PASSENGER_AUTH_FIGMA.heroRadius),
          backgroundColor: PASSENGER_AUTH_FIGMA.heroFill,
          overflow: "hidden",
        }}
      >
        <Image
          source={ILLUSTRATION}
          style={{
            width: "100%",
            height: "100%",
          }}
          resizeMode="stretch"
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
          <View
            style={{
              width: s(PASSENGER_AUTH_FIGMA.dotActiveWidth),
              height: s(PASSENGER_AUTH_FIGMA.dotActiveHeight),
              borderRadius: s(4),
              backgroundColor: PASSENGER_AUTH_FIGMA.dotActive,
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
          Económico, fácil, rápido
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
          Pide un chofer para remplazo en pocos pasos desde la app, con tarifas
          super accesibles. Si tienes dudas nuestro soporte está disponible 24 x
          7.
        </Text>
      </View>

      <View style={{ flex: 1 }} />

      <Pressable
        onPress={onNext}
        style={{
          marginHorizontal: s(PASSENGER_AUTH_FIGMA.ctaX),
          marginBottom: s(
            PASSENGER_AUTH_FIGMA.designHeight -
              PASSENGER_AUTH_FIGMA.ctaY -
              PASSENGER_AUTH_FIGMA.ctaHeight,
          ),
          height: s(PASSENGER_AUTH_FIGMA.ctaHeight),
          borderRadius: s(PASSENGER_AUTH_FIGMA.ctaRadius),
          backgroundColor: PASSENGER_AUTH_FIGMA.ctaFill,
          alignItems: "center",
          justifyContent: "center",
        }}
        accessibilityRole="button"
        accessibilityLabel="Comenzar"
      >
        <Text
          style={{
            fontFamily: POPPINS.bold,
            fontSize: s(PASSENGER_AUTH_FIGMA.ctaLabelSize),
            color: PASSENGER_AUTH_FIGMA.ctaOnDark,
          }}
        >
          Comenzar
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
