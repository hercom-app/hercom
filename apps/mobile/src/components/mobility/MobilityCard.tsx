import type { ReactNode } from "react";
import { Pressable, Text, View, type StyleProp, type ViewStyle } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { MOBILITY, POPPINS } from "../../constants/theme";

export function MobilityCard({
  children,
  style,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View
      style={[
        {
          backgroundColor: MOBILITY.surface,
          borderRadius: MOBILITY.radius.card,
          borderWidth: 1,
          borderColor: MOBILITY.border,
          padding: 16,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}

export function MobilityIconWell({ children }: { children: ReactNode }) {
  return (
    <View
      style={{
        width: 40,
        height: 40,
        borderRadius: MOBILITY.radius.well,
        backgroundColor: MOBILITY.well,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      {children}
    </View>
  );
}

export function MobilityRow({
  title,
  subtitle,
  icon,
  onPress,
  last = false,
}: {
  title: string;
  subtitle?: string;
  icon?: ReactNode;
  onPress?: () => void;
  last?: boolean;
}) {
  const body = (
    <View
      style={{
        minHeight: 56,
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
        paddingVertical: MOBILITY.space.row,
        borderBottomWidth: last ? 0 : 1,
        borderBottomColor: MOBILITY.border,
      }}
    >
      {icon !== undefined ? <MobilityIconWell>{icon}</MobilityIconWell> : null}
      <View style={{ flex: 1 }}>
        <Text
          style={{
            fontFamily: POPPINS.semibold,
            fontSize: MOBILITY.type.body,
            color: MOBILITY.ink,
          }}
        >
          {title}
        </Text>
        {subtitle !== undefined && subtitle !== "" ? (
          <Text
            style={{
              fontFamily: POPPINS.regular,
              fontSize: MOBILITY.type.caption,
              color: MOBILITY.muted,
              marginTop: 2,
            }}
          >
            {subtitle}
          </Text>
        ) : null}
      </View>
      {onPress !== undefined ? (
        <Ionicons name="chevron-forward" size={18} color={MOBILITY.muted} />
      ) : null}
    </View>
  );

  if (onPress === undefined) {
    return body;
  }
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={title}>
      {body}
    </Pressable>
  );
}
