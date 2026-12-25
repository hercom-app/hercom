import { Coins } from "lucide-react-native";
import { Image, Text, View } from "react-native";
import { HERCOM_COLORS, POPPINS } from "../constants/theme";
import { DrawerIcon } from "./DrawerIcons";
import { AppIcon } from "./icons/AppIcon";

const yapeLogo = require("../../assets/images/yape.jpg");
const plinLogo = require("../../assets/images/plin.jpg");

export function YapeMark({ height = 36 }: { height?: number }) {
  return (
    <Image
      source={yapeLogo}
      resizeMode="contain"
      accessibilityLabel="Yape"
      style={{ height, width: height, borderRadius: 6 }}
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

/** Saldo en efectivo; solo el chofer elige este medio al cerrar el viaje. */
export function EfectivoMark({ color = HERCOM_COLORS.text }: { color?: string }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
      <AppIcon icon={Coins} size={20} color={color} />
      <Text style={{ fontFamily: POPPINS.semibold, fontSize: 15, color }}>Efectivo</Text>
    </View>
  );
}
