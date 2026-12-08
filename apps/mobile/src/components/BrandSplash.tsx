import { Image, View } from "react-native";
import { HERCOM_COLORS } from "../constants/theme";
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
      style={{ flex: 1, backgroundColor: HERCOM_COLORS.primary }}
      onLayout={handleLayout}
    >
      <Image
        source={require("../../assets/images/splash-solid.png")}
        accessibilityLabel="Hercom"
        resizeMode="cover"
        style={{ flex: 1, width: "100%", height: "100%" }}
      />
    </View>
  );
}
