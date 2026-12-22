import { Image, Text, View } from "react-native";
import { HERCOM_COLORS, POPPINS } from "../constants/theme";
import { DrawerIcon } from "./DrawerIcons";

const yapeLogo = require("../../assets/images/yape.png");
const plinLogo = require("../../assets/images/plin.jpg");

export function YapeMark({ height = 36 }: { height?: number }) {
  return (
    <Image
      source={yapeLogo}
      resizeMode="contain"
      accessibilityLabel="Yape"
      style={{ height, width: height * 0.84, backgroundColor: HERCOM_COLORS.white }}
    />
  );
}

export function PlinMark({ height = 36 }: { height?: number }) {
  return (
    <Image
      source={plinLogo}
      resizeMode="contain"
      accessibilityLabel="Plin"
      style={{ height, width: height, backgroundColor: HERCOM_COLORS.white }}
    />
  );
}

export function TransferenciaMark({
  color = HERCOM_COLORS.text,
}: {
  color?: string;
}) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
      <DrawerIcon name="card" color={color} size={18} />
      <Text style={{ fontFamily: POPPINS.semibold, fontSize: 13, letterSpacing: 0.4, color }}>
        TRANSFERENCIA
      </Text>
    </View>
  );
}
