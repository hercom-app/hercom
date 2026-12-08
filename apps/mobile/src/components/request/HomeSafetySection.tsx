import type { ComponentProps, ReactNode } from "react";
import { Image, Linking, Platform, Pressable, Text, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import Svg, { Circle, Defs, Line, LinearGradient, Path, Rect, Stop } from "react-native-svg";
import { HERCOM_COLORS, POPPINS } from "../../constants/theme";
import { SAFETY_PRIORITY_PHOTO } from "../../constants/homeAssets";

/** Azul sobrio con contraste WCAG AA sobre texto blanco (#FFFFFF). */
const INFORM_CTA_BG = "#1D3F8B";
const INFORM_CTA_BG_PRESSED = "#172E66";

const BENTO_BG = "#131E33";
const BENTO_BORDER = "rgba(255, 255, 255, 0.08)";

const CARD_SHADOW = Platform.select({
  ios: {
    shadowColor: "#0F172A",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 14,
  },
  android: { elevation: 3 },
  default: {},
});

const SOFT_BUTTON_SHADOW = Platform.select({
  ios: {
    shadowColor: "#0F172A",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 6,
  },
  android: { elevation: 2 },
  default: {},
});

function WarningTriangleIcon({
  size = 14,
  color = "rgba(255, 255, 255, 0.75)",
}: {
  size?: number;
  color?: string;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M12 3.5 2.5 20h19L12 3.5Z"
        stroke={color}
        strokeWidth={1.6}
        strokeLinejoin="round"
      />
      <Path d="M12 9v5" stroke={color} strokeWidth={1.8} strokeLinecap="round" />
      <Circle cx={12} cy={17} r={1} fill={color} />
    </Svg>
  );
}

const CONSEQUENCE_ICON_COLOR = "#0F172A";
const CONSEQUENCE_ICON_SIZE = 32;
const CONSEQUENCE_ICON_OPACITY = 0.2;
const CONSEQUENCE_CARD_MIN_HEIGHT = 108;

function ConsequenceMciIcon({
  name,
  size = CONSEQUENCE_ICON_SIZE,
}: {
  name: ComponentProps<typeof MaterialCommunityIcons>["name"];
  size?: number;
}) {
  return (
    <MaterialCommunityIcons
      name={name}
      size={size}
      color={CONSEQUENCE_ICON_COLOR}
    />
  );
}

/** Recibo + monedas apiladas (Material Community Icons). */
function ReceiptWithCoinsWatermark() {
  return (
    <View style={{ width: 38, height: 34 }}>
      <MaterialCommunityIcons
        name="receipt-text-outline"
        size={30}
        color={CONSEQUENCE_ICON_COLOR}
        style={{ position: "absolute", top: 0, left: 0 }}
      />
      <MaterialCommunityIcons
        name="cash-multiple"
        size={17}
        color={CONSEQUENCE_ICON_COLOR}
        style={{ position: "absolute", bottom: 0, right: 0 }}
      />
    </View>
  );
}

const BENTO_GRID_CELL = 18;

function BentoCardBackdrop() {
  const verticalLines = Array.from({ length: 14 }, (_, index) => index);
  const horizontalLines = Array.from({ length: 10 }, (_, index) => index);

  return (
    <View pointerEvents="none" style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }}>
      <Svg width="100%" height="100%" preserveAspectRatio="none" style={{ position: "absolute" }}>
        <Defs>
          <LinearGradient id="bentoBg" x1="0%" y1="0%" x2="100%" y2="100%">
            <Stop offset="0%" stopColor="#243B5C" stopOpacity={1} />
            <Stop offset="45%" stopColor="#172742" stopOpacity={1} />
            <Stop offset="100%" stopColor="#0F172A" stopOpacity={1} />
          </LinearGradient>
          <LinearGradient id="bentoGlow" x1="100%" y1="0%" x2="0%" y2="100%">
            <Stop offset="0%" stopColor="#3D5A80" stopOpacity={0.35} />
            <Stop offset="55%" stopColor="#1E293B" stopOpacity={0.08} />
            <Stop offset="100%" stopColor="#0F172A" stopOpacity={0} />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#bentoBg)" />
        <Rect width="100%" height="100%" fill="url(#bentoGlow)" />
      </Svg>
      <Svg width="100%" height="100%" style={{ position: "absolute", opacity: 0.55 }}>
        {verticalLines.map((index) => (
          <Line
            key={`v-${index}`}
            x1={index * BENTO_GRID_CELL}
            y1={0}
            x2={index * BENTO_GRID_CELL}
            y2={220}
            stroke="rgba(255, 255, 255, 0.07)"
            strokeWidth={1}
          />
        ))}
        {horizontalLines.map((index) => (
          <Line
            key={`h-${index}`}
            x1={0}
            y1={index * BENTO_GRID_CELL}
            x2={400}
            y2={index * BENTO_GRID_CELL}
            stroke="rgba(255, 255, 255, 0.07)"
            strokeWidth={1}
          />
        ))}
      </Svg>
    </View>
  );
}

function FatalitiesBentoCard() {
  return (
    <View
      style={{
        borderRadius: 16,
        backgroundColor: BENTO_BG,
        borderWidth: 1,
        borderColor: BENTO_BORDER,
        padding: 16,
        gap: 14,
        overflow: "hidden",
      }}
    >
      <BentoCardBackdrop />

      <View style={{ gap: 14, zIndex: 1 }}>
      <View
        style={{
          alignSelf: "flex-start",
          flexDirection: "row",
          alignItems: "flex-start",
          gap: 6,
          maxWidth: "100%",
          paddingHorizontal: 10,
          paddingVertical: 6,
          borderRadius: 12,
          backgroundColor: "rgba(255, 255, 255, 0.08)",
          borderWidth: 1,
          borderColor: "rgba(255, 255, 255, 0.1)",
        }}
      >
        <View style={{ marginTop: 1 }}>
          <WarningTriangleIcon size={13} color="rgba(255, 255, 255, 0.72)" />
        </View>
        <Text
          style={{
            flexShrink: 1,
            fontFamily: POPPINS.medium,
            fontSize: 11,
            lineHeight: 15,
            color: "rgba(255, 255, 255, 0.82)",
          }}
        >
          Promedio de víctimas anuales por país
        </Text>
      </View>

      <View style={{ flexDirection: "row", alignItems: "stretch", minHeight: 72 }}>
        <View style={{ flex: 1, justifyContent: "center", gap: 4, paddingRight: 12 }}>
          <Text
            style={{
              fontFamily: POPPINS.medium,
              fontSize: 12,
              lineHeight: 16,
              color: "rgba(255, 255, 255, 0.62)",
            }}
          >
            Fallecidos 2025
          </Text>
          <Text
            style={{
              fontFamily: POPPINS.bold,
              fontSize: 28,
              lineHeight: 32,
              color: HERCOM_COLORS.white,
              fontVariant: ["tabular-nums"],
            }}
          >
            2,979
          </Text>
        </View>
        <View style={{ width: 1, backgroundColor: "rgba(255, 255, 255, 0.1)" }} />
        <View style={{ flex: 1, justifyContent: "center", gap: 4, paddingLeft: 12 }}>
          <Text
            style={{
              fontFamily: POPPINS.medium,
              fontSize: 12,
              lineHeight: 16,
              color: "rgba(255, 255, 255, 0.62)",
            }}
          >
            Fallecidos 2026
          </Text>
          <Text
            style={{
              fontFamily: POPPINS.bold,
              fontSize: 28,
              lineHeight: 32,
              color: HERCOM_COLORS.white,
              fontVariant: ["tabular-nums"],
            }}
          >
            2,664
          </Text>
        </View>
      </View>

      <View
        style={{
          paddingHorizontal: 12,
          paddingVertical: 10,
          borderRadius: 12,
          backgroundColor: "rgba(255, 255, 255, 0.06)",
          borderWidth: 1,
          borderColor: "rgba(255, 255, 255, 0.08)",
        }}
      >
        <Text
          style={{
            fontFamily: POPPINS.regular,
            fontSize: 12,
            lineHeight: 17,
            color: "rgba(255, 255, 255, 0.78)",
            textAlign: "center",
          }}
        >
          8 muertes diarias
        </Text>
      </View>
      </View>
    </View>
  );
}

type ConsequenceCardProps = {
  message: string;
  backgroundColor: string;
  accessibilityLabel: string;
  watermark: ReactNode;
};

type ConsequenceCardConfig = {
  message: string;
  backgroundColor: string;
  accessibilityLabel: string;
  watermarkName?: ComponentProps<typeof MaterialCommunityIcons>["name"];
  watermarkCustom?: "receiptCoins";
};

const CONSEQUENCE_CARDS: ConsequenceCardConfig[] = [
  {
    message: "Retención de tu vehículo.",
    backgroundColor: "#CFCAC0",
    accessibilityLabel: "Retención de tu vehículo.",
    watermarkName: "tow-truck",
  },
  {
    message: "Suspensión de brevete.",
    backgroundColor: "#C4CED6",
    accessibilityLabel: "Suspensión de brevete.",
    watermarkName: "card-account-details-outline",
  },
  {
    message: "Multa hasta S/ 5,500",
    backgroundColor: "#9AAAB8",
    accessibilityLabel: "Multa hasta cinco mil quinientos soles.",
    watermarkCustom: "receiptCoins",
  },
  {
    message: "Cárcel por muchos años",
    backgroundColor: "#B8B0A8",
    accessibilityLabel: "Cárcel por muchos años.",
    watermarkName: "gavel",
  },
];

function ConsequenceCard({
  message,
  backgroundColor,
  accessibilityLabel,
  watermark,
}: ConsequenceCardProps) {
  return (
    <View
      accessible
      accessibilityLabel={accessibilityLabel}
      style={{
        flex: 1,
        minWidth: 0,
        minHeight: CONSEQUENCE_CARD_MIN_HEIGHT,
        borderRadius: 14,
        backgroundColor,
        borderWidth: 1,
        borderColor: "rgba(15, 23, 42, 0.06)",
        paddingHorizontal: 12,
        paddingVertical: 12,
        overflow: "hidden",
      }}
    >
      <Text
        numberOfLines={3}
        style={{
          fontFamily: POPPINS.semibold,
          fontSize: 13,
          lineHeight: 18,
          color: "#0F172A",
          maxWidth: "78%",
        }}
      >
        {message}
      </Text>
      <View style={{ flex: 1, minHeight: 8 }} />
      <View
        pointerEvents="none"
        style={{
          alignSelf: "flex-end",
          opacity: CONSEQUENCE_ICON_OPACITY,
        }}
      >
        {watermark}
      </View>
    </View>
  );
}

function consequenceWatermark(card: ConsequenceCardConfig): ReactNode {
  if (card.watermarkCustom === "receiptCoins") {
    return <ReceiptWithCoinsWatermark />;
  }
  if (card.watermarkName !== undefined) {
    return <ConsequenceMciIcon name={card.watermarkName} />;
  }
  return null;
}

function ConsequenceCardsGrid() {
  const rows = [CONSEQUENCE_CARDS.slice(0, 2), CONSEQUENCE_CARDS.slice(2, 4)];
  return (
    <View style={{ gap: 10 }}>
      {rows.map((row) => (
        <View
          key={row.map((card) => card.message).join("-")}
          style={{ flexDirection: "row", gap: 10, alignItems: "stretch" }}
        >
          {row.map((card) => (
            <ConsequenceCard
              key={card.message}
              message={card.message}
              backgroundColor={card.backgroundColor}
              accessibilityLabel={card.accessibilityLabel}
              watermark={consequenceWatermark(card)}
            />
          ))}
        </View>
      ))}
    </View>
  );
}

function InformMeButton({ commercialBaseUrl }: { commercialBaseUrl: string }) {
  return (
    <Pressable
      onPress={() => {
        void Linking.openURL(`${commercialBaseUrl}/cuidando-vidas`);
      }}
      accessibilityRole="link"
      accessibilityLabel="Infórmame más sobre cuidar vidas"
      style={{ marginTop: 2 }}
    >
      {({ pressed }) => (
        <View
          style={{
            minHeight: 52,
            borderRadius: 12,
            paddingVertical: 14,
            paddingHorizontal: 20,
            backgroundColor: pressed ? INFORM_CTA_BG_PRESSED : INFORM_CTA_BG,
            alignItems: "center",
            justifyContent: "center",
            ...SOFT_BUTTON_SHADOW,
          }}
        >
          <Text
            style={{
              fontFamily: POPPINS.semibold,
              fontSize: 15,
              lineHeight: 20,
              color: HERCOM_COLORS.white,
              letterSpacing: 0.2,
            }}
          >
            Infórmame más →
          </Text>
        </View>
      )}
    </Pressable>
  );
}

/** Sección de consecuencias legales bajo la foto de prioridad (home cliente). */
export function HomeSafetySection({ commercialBaseUrl }: { commercialBaseUrl: string }) {
  return (
    <View style={{ gap: 12 }}>
      <Text
        style={{
          fontFamily: POPPINS.bold,
          fontSize: 18,
          lineHeight: 24,
          color: HERCOM_COLORS.text,
        }}
      >
        Cuidamos de ti y tu familia
      </Text>

      <View
        style={{
          borderRadius: 20,
          backgroundColor: HERCOM_COLORS.white,
          borderWidth: 1,
          borderColor: HERCOM_COLORS.border,
          overflow: "hidden",
          ...CARD_SHADOW,
        }}
      >
        <View style={{ height: 232 }}>
          <Image
            source={SAFETY_PRIORITY_PHOTO}
            resizeMode="cover"
            accessibilityIgnoresInvertColors
            accessibilityLabel="Escena de un accidente de tránsito"
            style={{ width: "100%", height: "100%" }}
          />
          <View
            style={{
              position: "absolute",
              bottom: 0,
              left: 0,
              right: 0,
              paddingHorizontal: 16,
              paddingTop: 24,
              paddingBottom: 16,
              backgroundColor: "rgba(15, 23, 42, 0.62)",
            }}
          >
            <Text
              style={{
                fontFamily: POPPINS.bold,
                fontSize: 16,
                lineHeight: 21,
                letterSpacing: 0.28,
                color: HERCOM_COLORS.white,
              }}
            >
              Tu seguridad es nuestra prioridad
            </Text>
            <Text
              style={{
                marginTop: 6,
                fontFamily: POPPINS.regular,
                fontSize: 13,
                lineHeight: 18,
                color: "rgba(255, 255, 255, 0.82)",
              }}
            >
              Pide un chofer para remplazo.
            </Text>
          </View>
        </View>

        <View style={{ paddingHorizontal: 14, paddingTop: 14, paddingBottom: 16, gap: 12 }}>
          <Text
            style={{
              fontFamily: POPPINS.bold,
              fontSize: 17,
              lineHeight: 22,
              color: HERCOM_COLORS.text,
            }}
          >
            Tomar y manejar no es una anécdota
          </Text>

          <FatalitiesBentoCard />
          <ConsequenceCardsGrid />
          <InformMeButton commercialBaseUrl={commercialBaseUrl} />
        </View>
      </View>
    </View>
  );
}