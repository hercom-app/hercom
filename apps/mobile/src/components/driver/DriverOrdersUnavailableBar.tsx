import { Pressable, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { DRIVER_ORDERS_UNAVAILABLE_MESSAGE } from "../../lib/driverPayoutReady";
import { MOBILITY, POPPINS, RADIUS } from "../../constants/theme";

type DriverOrdersUnavailableBarProps = {
  onPress: () => void;
  /** En mapa: respeta notch; en perfil va dentro del scroll. */
  variant?: "map" | "inline";
};

/** Aviso premium cuando faltan datos de cobro (Yape/Plin). */
export function DriverOrdersUnavailableBar({
  onPress,
  variant = "inline",
}: DriverOrdersUnavailableBarProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={DRIVER_ORDERS_UNAVAILABLE_MESSAGE}
      style={({ pressed }) => ({
        flexDirection: "row",
        alignItems: "center",
        gap: 10,
        backgroundColor: "#E11D48",
        paddingHorizontal: 16,
        paddingVertical: 12,
        marginBottom: variant === "inline" ? 12 : 0,
        borderRadius: variant === "inline" ? RADIUS.control : RADIUS.control,
        opacity: pressed ? 0.92 : 1,
      })}
    >
      <Text
        style={{
          flex: 1,
          fontFamily: POPPINS.semibold,
          fontSize: 14,
          lineHeight: 18,
          color: MOBILITY.accentInk,
        }}
      >
        {DRIVER_ORDERS_UNAVAILABLE_MESSAGE}
      </Text>
      <View
        style={{
          width: 28,
          height: 28,
          borderRadius: 14,
          borderWidth: 1.5,
          borderColor: "rgba(255,255,255,0.65)",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Ionicons name="chevron-forward" size={16} color={MOBILITY.accentInk} />
      </View>
    </Pressable>
  );
}