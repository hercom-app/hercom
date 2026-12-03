import { Text, View } from "react-native";
import { WALLET_FONT, WALLET_TYPE, useWalletTheme } from "./walletUiTheme";

export function MercadoPagoMark({ size = 44 }: { size?: number }) {
  const wallet = useWalletTheme();
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 4,
        backgroundColor: "#009EE3",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Text
        style={{
          fontFamily: WALLET_FONT.bold,
          fontSize: WALLET_TYPE.caption,
          color: "#fff",
        }}
      >
        MP
      </Text>
    </View>
  );
}