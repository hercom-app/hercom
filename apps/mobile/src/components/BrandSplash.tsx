import { Image, View } from "react-native";
import {
  BRAND_SPLASH_BACKGROUND,
  BRAND_SPLASH_MARK,
} from "../constants/brandSplash";
/** Splash de marca en JS (reanudación / pantallas internas). Arranque en frío = splash nativo. */
export function BrandSplash({
  onLayout,
}: {
  onLayout?: () => void;
}) {
  return (
    <View
      style={{
        flex: 1,
        backgroundColor: BRAND_SPLASH_BACKGROUND,
        alignItems: "center",
        justifyContent: "center",
      }}
      onLayout={onLayout}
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
