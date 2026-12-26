import type { ReactNode } from "react";
import { View, type StyleProp, type ViewStyle } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { SHEET_SHADOW } from "../ui";
import { HERCOM_COLORS, MOBILITY } from "../../constants/theme";

type MobilitySheetProps = {
  children: ReactNode;
  height?: number;
  showHandle?: boolean;
  style?: StyleProp<ViewStyle>;
  contentStyle?: StyleProp<ViewStyle>;
};

/** Bottom sheet blanco sobre el mapa. */
export function MobilitySheet({
  children,
  height,
  showHandle = true,
  style,
  contentStyle,
}: MobilitySheetProps) {
  const insets = useSafeAreaInsets();

  return (
    <View
      className="overflow-hidden"
      style={[
        {
          backgroundColor: HERCOM_COLORS.white,
          borderTopLeftRadius: MOBILITY.radius.sheet,
          borderTopRightRadius: MOBILITY.radius.sheet,
          paddingBottom: insets.bottom + 8,
          ...(height !== undefined ? { height } : {}),
        },
        SHEET_SHADOW,
        style,
      ]}
    >
      {showHandle && (
        <View className="items-center pb-2 pt-3">
          <View
            className="h-1 w-10"
            style={{
              backgroundColor: HERCOM_COLORS.border,
              borderRadius: 4,
            }}
          />
        </View>
      )}
      <View style={[{ flex: height !== undefined ? 1 : undefined }, contentStyle]}>
        {children}
      </View>
    </View>
  );
}
