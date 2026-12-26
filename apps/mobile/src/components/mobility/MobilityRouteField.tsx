import { Pressable, Text, View } from "react-native";
import { HERCOM_COLORS, MOBILITY, POPPINS } from "../../constants/theme";

export function MobilityRouteField({
  label,
  value,
  placeholder,
  active = false,
  tone = "origin",
  onPress,
}: {
  label: string;
  value?: string;
  placeholder: string;
  active?: boolean;
  tone?: "origin" | "destination";
  onPress: () => void;
}) {
  const filled = value !== undefined && value.trim() !== "";
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={{
        minHeight: 56,
        borderRadius: MOBILITY.radius.control,
        borderWidth: 1,
        borderColor: active ? MOBILITY.accent : MOBILITY.border,
        backgroundColor: MOBILITY.surface,
        paddingHorizontal: 14,
        flexDirection: "row",
        alignItems: "center",
        gap: 10,
      }}
    >
      <View
        style={{
          width: 10,
          height: 10,
          borderRadius: 5,
          backgroundColor:
            tone === "origin" ? HERCOM_COLORS.success : HERCOM_COLORS.primary,
        }}
      />
      <Text
        style={{
          width: 28,
          fontFamily: POPPINS.bold,
          fontSize: MOBILITY.type.body,
          color: MOBILITY.muted,
        }}
      >
        {label}
      </Text>
      <Text
        numberOfLines={1}
        style={{
          flex: 1,
          fontFamily: POPPINS.medium,
          fontSize: MOBILITY.type.body,
          color: filled ? MOBILITY.ink : MOBILITY.muted,
        }}
      >
        {filled ? value : placeholder}
      </Text>
    </Pressable>
  );
}
