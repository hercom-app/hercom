import { Image, StyleSheet, useWindowDimensions, View } from "react-native";
import { PASSENGER_INICIO_FIGMA as T } from "../constants/passengerAuthFigma";

const LOGIN_MAP = require("../../assets/images/auth/inicio/login-map.jpg");

/** Franja azul con el mapa del frame Figma Inicio (`2160:397`). */
export function SignInScreenBackground() {
  const { width, height } = useWindowDimensions();
  const bandHeight = height * T.bandRatio;
  const mapWidth = width + 156;
  const mapHeight = bandHeight * 1.2 * 1.1937;

  return (
    <View style={styles.root} pointerEvents="none">
      <View style={[styles.band, { height: bandHeight }]}>
        <Image
          source={LOGIN_MAP}
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            width: mapWidth,
            height: mapHeight,
          }}
          resizeMode="cover"
          accessibilityIgnoresInvertColors
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    ...StyleSheet.absoluteFill,
    backgroundColor: T.bottom,
  },
  band: {
    width: "100%",
    backgroundColor: T.band,
    borderBottomLeftRadius: T.bandRadius,
    borderBottomRightRadius: T.bandRadius,
    overflow: "hidden",
  },
});
