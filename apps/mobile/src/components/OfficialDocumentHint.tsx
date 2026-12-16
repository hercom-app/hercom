import { Linking, Text, TouchableOpacity, View } from "react-native";
import { MOBILITY, POPPINS } from "../constants/theme";

type OfficialDocumentHintProps = {
  title: string;
  linkLabel: string;
  url: string;
};

/** Enlace al portal oficial. Hercom no tramita el documento. */
export function OfficialDocumentHint({
  title,
  linkLabel,
  url,
}: OfficialDocumentHintProps) {
  return (
    <View
      style={{
        marginBottom: 12,
        overflow: "hidden",
        backgroundColor: MOBILITY.canvas,
        borderRadius: MOBILITY.radius.control,
        borderWidth: 1,
        borderColor: MOBILITY.border,
      }}
    >
      <View style={{ paddingHorizontal: 14, paddingTop: 12, paddingBottom: 8 }}>
        <Text
          style={{
            fontFamily: POPPINS.semibold,
            fontSize: 13,
            lineHeight: 18,
            color: MOBILITY.ink,
          }}
        >
          {title}
        </Text>
      </View>
      <TouchableOpacity
        onPress={() => void Linking.openURL(url)}
        accessibilityRole="link"
        activeOpacity={0.75}
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          paddingHorizontal: 14,
          paddingVertical: 12,
          borderTopWidth: 1,
          borderTopColor: MOBILITY.border,
        }}
      >
        <Text
          style={{
            flex: 1,
            paddingRight: 12,
            fontFamily: POPPINS.semibold,
            fontSize: 14,
            color: MOBILITY.accent,
          }}
        >
          {linkLabel}
        </Text>
        <Text
          style={{
            fontFamily: POPPINS.semibold,
            fontSize: 16,
            color: MOBILITY.accent,
          }}
        >
          →
        </Text>
      </TouchableOpacity>
    </View>
  );
}
