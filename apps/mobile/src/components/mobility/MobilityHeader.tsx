import type { ReactNode } from "react";
import { Pressable, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { HamburgerButton } from "../HamburgerButton";
import { MOBILITY, POPPINS } from "../../constants/theme";

type MobilityHeaderProps = {
  title: string;
  subtitle?: string;
  onOpenMenu?: () => void;
  onBack?: () => void;
  trailing?: ReactNode;
  variant?: "map" | "stack";
  backgroundColor?: string;
  titleFontSize?: number;
  divider?: boolean;
  topPadding?: number;
};

/** Cabecera Mobility: menú o volver, título centrado en stack. */
export function MobilityHeader({
  title,
  subtitle,
  onOpenMenu,
  onBack,
  trailing,
  variant = "stack",
  backgroundColor,
  titleFontSize,
  divider = false,
}: MobilityHeaderProps) {
  const insets = useSafeAreaInsets();
  const isMap = variant === "map";
  const centered = onBack !== undefined;

  return (
    <View
      style={{
        paddingTop: isMap ? 0 : insets.top + 4,
        paddingBottom: 12,
        paddingHorizontal: MOBILITY.space.screen,
        backgroundColor: isMap
          ? "transparent"
          : (backgroundColor ?? MOBILITY.canvas),
        borderBottomWidth: isMap || !divider ? 0 : 1,
        borderBottomColor: MOBILITY.border,
      }}
    >
      <View className="flex-row items-center gap-3">
        {onBack !== undefined ? (
          <Pressable
            onPress={onBack}
            accessibilityRole="button"
            accessibilityLabel="Volver"
            style={{
              width: 44,
              height: 44,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Ionicons name="chevron-back" size={26} color={MOBILITY.ink} />
          </Pressable>
        ) : onOpenMenu !== undefined ? (
          <HamburgerButton onPress={onOpenMenu} variant="light" />
        ) : centered ? (
          <View style={{ width: 44 }} />
        ) : null}
        <View className="min-w-0 flex-1">
          <Text
            numberOfLines={1}
            style={{
              fontFamily: POPPINS.bold,
              fontSize: titleFontSize ?? (centered ? 17 : MOBILITY.type.headline),
              color: MOBILITY.ink,
              textAlign: centered ? "center" : "left",
            }}
          >
            {title}
          </Text>
          {subtitle !== undefined && subtitle !== "" && (
            <Text
              numberOfLines={1}
              style={{
                fontFamily: POPPINS.regular,
                fontSize: MOBILITY.type.caption,
                color: MOBILITY.muted,
                marginTop: 2,
                textAlign: centered ? "center" : "left",
              }}
            >
              {subtitle}
            </Text>
          )}
        </View>
        {trailing ?? (centered ? <View style={{ width: 44 }} /> : null)}
      </View>
    </View>
  );
}
