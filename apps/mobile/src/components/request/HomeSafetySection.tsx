import type { ReactNode } from "react";
import { Image, Linking, Platform, Pressable, Text, View } from "react-native";
import Svg, { Circle, Path, Rect } from "react-native-svg";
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

function GavelWatermarkIcon({ size = 36, color = "#0F172A" }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M4 20h16M8 16l8-8M14 6l2-2 2 2-2 2"
        stroke={color}
        strokeWidth={1.4}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path d="M6 18 10 14" stroke={color} strokeWidth={1.4} strokeLinecap="round" />
    </Svg>
  );
}

function ReceiptWatermarkIcon({ size = 36, color = "#0F172A" }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M7 4h10a1 1 0 0 1 1 1v14l-2-1.5-2 1.5-2-1.5-2 1.5-2-1.5-2 1.5V5a1 1 0 0 1 1-1Z"
        stroke={color}
        strokeWidth={1.4}
        strokeLinejoin="round"
      />
      <Path d="M9 8h6M9 11h6M9 14h4" stroke={color} strokeWidth={1.4} strokeLinecap="round" />
    </Svg>
  );
}

function GarageWatermarkIcon({ size = 36, color = "#0F172A" }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M4 10 12 4l8 6v9a1 1 0 0 1-1 1h-5v-6H10v6H5a1 1 0 0 1-1-1v-9Z"
        stroke={color}
        strokeWidth={1.4}
        strokeLinejoin="round"
      />
      <Rect x={9} y={14} width={6} height={6} rx={0.5} stroke={color} strokeWidth={1.4} />
    </Svg>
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
      <View
        pointerEvents="none"
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          opacity: 0.35,
        }}
      >
        {[0, 1, 2, 3, 4].map((i) => (
          <View
            key={`h-${i}`}
            style={{
              position: "absolute",
              left: 0,
              right: 0,
              top: 12 + i * 28,
              height: 1,
              backgroundColor: "rgba(255, 255, 255, 0.04)",
            }}
          />
        ))}
      </View>

      <View
        style={{
          alignSelf: "flex-start",
          flexDirection: "row",
          alignItems: "center",
          gap: 6,
          paddingHorizontal: 10,
          paddingVertical: 5,
          borderRadius: 999,
          backgroundColor: "rgba(255, 255, 255, 0.08)",
          borderWidth: 1,
          borderColor: "rgba(255, 255, 255, 0.1)",
        }}
      >
        <WarningTriangleIcon size={13} color="rgba(255, 255, 255, 0.72)" />
        <Text
          style={{
            fontFamily: POPPINS.medium,
            fontSize: 12,
            lineHeight: 16,
            color: "rgba(255, 255, 255, 0.82)",
          }}
        >
          Víctimas fatales en Perú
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
          flexDirection: "row",
          alignItems: "center",
          gap: 8,
          paddingHorizontal: 12,
          paddingVertical: 10,
          borderRadius: 12,
          backgroundColor: "rgba(255, 255, 255, 0.06)",
          borderWidth: 1,
          borderColor: "rgba(255, 255, 255, 0.08)",
        }}
      >
        <WarningTriangleIcon size={14} color="rgba(255, 255, 255, 0.55)" />
        <Text
          style={{
            flex: 1,
            fontFamily: POPPINS.regular,
            fontSize: 12,
            lineHeight: 17,
            color: "rgba(255, 255, 255, 0.78)",
          }}
        >
          Promedio: ~8 muertes diarias en vías del país
        </Text>
      </View>
    </View>
  );
}

type ConsequenceCardProps = {
  title: string;
  detail: string;
  backgroundColor: string;
  accessibilityLabel: string;
  watermark: ReactNode;
};

function ConsequenceCard({
  title,
  detail,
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
        minHeight: 118,
        borderRadius: 14,
        backgroundColor,
        borderWidth: 1,
        borderColor: "rgba(15, 23, 42, 0.06)",
        paddingHorizontal: 10,
        paddingTop: 10,
        paddingBottom: 12,
        justifyContent: "flex-end",
        overflow: "hidden",
      }}
    >
      <View
        pointerEvents="none"
        style={{
          position: "absolute",
          top: 6,
          right: 6,
          opacity: 0.25,
        }}
      >
        {watermark}
      </View>
      <Text
        numberOfLines={1}
        style={{
          fontFamily: POPPINS.semibold,
          fontSize: 14,
          lineHeight: 18,
          color: "#0F172A",
        }}
      >
        {title}
      </Text>
      <Text
        numberOfLines={2}
        style={{
          marginTop: 4,
          minHeight: 34,
          fontFamily: POPPINS.medium,
          fontSize: 12,
          lineHeight: 16,
          color: "#334155",
        }}
      >
        {detail}
      </Text>
    </View>
  );
}

function ConsequenceCardsRow() {
  return (
    <View style={{ flexDirection: "row", gap: 10, alignItems: "stretch" }}>
      <ConsequenceCard
        title="Prisión"
        detail="Pena de cárcel"
        backgroundColor="#C4CED6"
        accessibilityLabel="Prisión. Pena de cárcel."
        watermark={<GavelWatermarkIcon />}
      />
      <ConsequenceCard
        title="Multa"
        detail="S/ 5,500"
        backgroundColor="#9AAAB8"
        accessibilityLabel="Multa. Cinco mil quinientos soles."
        watermark={<ReceiptWatermarkIcon />}
      />
      <ConsequenceCard
        title="Depósito"
        detail="Internamiento del vehículo"
        backgroundColor="#CFCAC0"
        accessibilityLabel="Depósito. Internamiento del vehículo."
        watermark={<GarageWatermarkIcon />}
      />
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
          <ConsequenceCardsRow />
          <InformMeButton commercialBaseUrl={commercialBaseUrl} />
        </View>
      </View>
    </View>
  );
}