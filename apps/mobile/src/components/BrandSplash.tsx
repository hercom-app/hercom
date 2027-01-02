import { Image, View } from "react-native";
import {
  BRAND_SPLASH_BACKGROUND,
  BRAND_SPLASH_MARK,
} from "../constants/brandSplash";
import { useNativeBrandSplashPainted } from "../lib/nativeBrandSplash";

/** Misma pieza que expo-splash-screen para que no haya salto de color al cargar. */
export function BrandSplash({
  onLayout,
}: {
  /** Primera pintura del splash JS; sirve para ocultar el splash nativo sin parpadeo. */
  onLayout?: () => void;
}) {
  const reportNativeSplashPainted = useNativeBrandSplashPainted();
  const handleLayout = () => {
    onLayout?.();
    reportNativeSplashPainted?.();
  };

  return (
    <View
      style={{
        flex: 1,
        backgroundColor: BRAND_SPLASH_BACKGROUND,
        alignItems: "center",
        justifyContent: "center",
      }}
      onLayout={handleLayout}
    >
      <Image
        source={require("../../assets/images/hercom-mark.png")}
        accessibilityLabel="Hercom"
        resizeMode="contain"
        style={BRAND_SPLASH_MARK}
      />
    </View>
  );
}
