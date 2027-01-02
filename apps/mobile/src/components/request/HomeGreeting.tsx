import { Text, View } from "react-native";
import { HERCOM_COLORS, POPPINS } from "../../constants/theme";
import { greetingLine } from "../../lib/homeGreeting";

type HomeGreetingProps = {
  firstName?: string | undefined;
};

export function HomeGreeting({ firstName }: HomeGreetingProps) {
  return (
    <View style={{ marginBottom: 18 }}>
      <Text
        style={{
          fontFamily: POPPINS.extrabold,
          fontSize: 22,
          lineHeight: 28,
          letterSpacing: -0.44,
          color: HERCOM_COLORS.text,
        }}
      >
        {greetingLine(firstName)}
      </Text>
    </View>
  );
}