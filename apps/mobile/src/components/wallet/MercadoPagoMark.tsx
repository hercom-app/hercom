import { Image, View } from "react-native";

const logo = require("../../../assets/images/mercado-pago.png");

/** Logo oficial Mercado Pago (soft-tech, sin caja MP). */
export function MercadoPagoMark({ height = 28 }: { height?: number }) {
  return (
    <View
      style={{
        height,
        aspectRatio: 2.75,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Image
        source={logo}
        resizeMode="contain"
        style={{ width: "100%", height: "100%" }}
        accessibilityLabel="Mercado Pago"
      />
    </View>
  );
}