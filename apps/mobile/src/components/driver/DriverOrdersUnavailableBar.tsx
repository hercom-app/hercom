import { Pressable, Text } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { DRIVER_ORDERS_UNAVAILABLE_MESSAGE } from "../../lib/driverPayoutReady";
import { POPPINS } from "../../constants/theme";

/** Guinda del card carmesí del home del cliente. */
const GUINDA = "#7F1D1D";

type DriverOrdersUnavailableBarProps = {
  onPress: () => void;
};

/** Franja bajo el reloj. El mapa queda debajo y no puede cubrirla. */
export function DriverOrdersUnavailableBar({ onPress }: DriverOrdersUnavailableBarProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={DRIVER_ORDERS_UNAVAILABLE_MESSAGE}
      style={({ pressed }) => ({
        height: 48,
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
        paddingHorizontal: 16,
        backgroundColor: GUINDA,
        opacity: pressed ? 0.92 : 1,
      })}
    >
      <Text
        style={{
          flex: 1,
          fontFamily: POPPINS.semibold,
          fontSize: 14,
          lineHeight: 18,
          color: "#FFFFFF",
        }}
      >
        {DRIVER_ORDERS_UNAVAILABLE_MESSAGE}
      </Text>
      <Ionicons name="chevron-forward" size={18} color="#FFFFFF" />
    </Pressable>
  );
}
