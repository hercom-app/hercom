import { Text, View } from "react-native";
import { MOBILITY, POPPINS } from "../../constants/theme";
import { MobilityCtaButton } from "../MobilityCtaButton";

export function MobilityEmpty({
  title,
  subtitle,
  actionLabel,
  onAction,
}: {
  title: string;
  subtitle?: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <View style={{ alignItems: "center", paddingHorizontal: 24, paddingVertical: 32 }}>
      <Text
        style={{
          fontFamily: POPPINS.bold,
          fontSize: MOBILITY.type.title,
          color: MOBILITY.ink,
          textAlign: "center",
        }}
      >
        {title}
      </Text>
      {subtitle !== undefined && subtitle !== "" ? (
        <Text
          style={{
            marginTop: 8,
            fontFamily: POPPINS.regular,
            fontSize: MOBILITY.type.body,
            color: MOBILITY.muted,
            textAlign: "center",
            lineHeight: 22,
          }}
        >
          {subtitle}
        </Text>
      ) : null}
      {actionLabel !== undefined && onAction !== undefined ? (
        <View style={{ alignSelf: "stretch", marginTop: 20 }}>
          <MobilityCtaButton label={actionLabel} onPress={onAction} />
        </View>
      ) : null}
    </View>
  );
}

export function MobilityError({
  title,
  subtitle,
}: {
  title: string;
  subtitle?: string;
}) {
  return <MobilityEmpty title={title} subtitle={subtitle} />;
}
