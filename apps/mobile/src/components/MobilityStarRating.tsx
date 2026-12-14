import { Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { MOBILITY, POPPINS } from "../constants/theme";

/** Mismo dorado que `DriverOfferModal` y ofertas de chofer. */
export const MOBILITY_STAR_GOLD = "#F5B400";
export const MOBILITY_STAR_EMPTY = "#E6E6E1";

type StarPickerProps = {
  score: number;
  onSelect: (value: number) => void;
  size?: number;
};

export function MobilityStarPicker({ score, onSelect, size = 40 }: StarPickerProps) {
  return (
    <View
      style={{
        flexDirection: "row",
        justifyContent: "center",
        alignItems: "center",
        gap: 10,
        marginVertical: 16,
      }}
    >
      {[1, 2, 3, 4, 5].map((value) => {
        const filled = value <= score;
        return (
          <TouchableOpacity
            key={value}
            onPress={() => onSelect(value)}
            activeOpacity={0.75}
            accessibilityRole="button"
            accessibilityLabel={`Valorar con ${value} de 5`}
            hitSlop={6}
            style={{ padding: 4 }}
          >
            <Ionicons
              name={filled ? "star" : "star-outline"}
              size={size}
              color={filled ? MOBILITY_STAR_GOLD : MOBILITY_STAR_EMPTY}
            />
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

type StarDisplayProps = {
  score: number;
  max?: number;
  size?: number;
  showValue?: boolean;
};

export function MobilityStarDisplay({
  score,
  max = 5,
  size = 22,
  showValue = false,
}: StarDisplayProps) {
  const clamped = Math.max(0, Math.min(max, Math.round(score)));
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 2 }}>
        {Array.from({ length: max }, (_, index) => {
          const value = index + 1;
          const filled = value <= clamped;
          return (
            <Ionicons
              key={value}
              name={filled ? "star" : "star-outline"}
              size={size}
              color={filled ? MOBILITY_STAR_GOLD : MOBILITY_STAR_EMPTY}
            />
          );
        })}
      </View>
      {showValue && (
        <Text
          style={{
            fontFamily: POPPINS.semibold,
            fontSize: 15,
            color: MOBILITY.ink,
          }}
        >
          {clamped.toFixed(1)}
        </Text>
      )}
    </View>
  );
}