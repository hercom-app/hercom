import { Image, Linking, Platform, Text, TouchableOpacity, View } from "react-native";
import { HERCOM_COLORS, POPPINS } from "../../constants/theme";
import { SAFETY_PRIORITY_PHOTO } from "../../constants/homeAssets";

type SafetyFactTone = "danger" | "primary" | "plain";

type SafetyFact = {
  key: string;
  label: string;
  value: string;
  caption: string;
  tone: SafetyFactTone;
};

/** Cifras publicadas en la web comercial, página /cuidando-vidas. */
const SAFETY_FACTS: SafetyFact[] = [
  {
    key: "fallecidos-2025",
    label: "Fallecidos en 2025",
    value: "2,979",
    caption: "Cerca de 8 muertes al día",
    tone: "plain",
  },
  {
    key: "fallecidos-2026",
    label: "Fallecidos en 2026",
    value: "2,664",
    caption: "Se mantiene la cifra de 8 muertes al día",
    tone: "danger",
  },
  {
    key: "accidente",
    label: "Multa con accidente",
    value: "S/ 5,500",
    caption: "Brevete cancelado de por vida",
    tone: "primary",
  },
  {
    key: "penal",
    label: "Otras consecuencias",
    value: "Cárcel",
    caption: "Vehículo al depósito",
    tone: "plain",
  },
];

const FACT_SURFACE: Record<
  SafetyFactTone,
  { background: string; label: string; value: string; caption: string; border: string }
> = {
  danger: {
    background: HERCOM_COLORS.danger,
    label: "rgba(255, 255, 255, 0.88)",
    value: HERCOM_COLORS.white,
    caption: HERCOM_COLORS.white,
    border: HERCOM_COLORS.danger,
  },
  primary: {
    background: HERCOM_COLORS.primary,
    label: "rgba(255, 255, 255, 0.88)",
    value: HERCOM_COLORS.white,
    caption: HERCOM_COLORS.white,
    border: HERCOM_COLORS.primary,
  },
  plain: {
    background: HERCOM_COLORS.white,
    label: HERCOM_COLORS.textMuted,
    value: HERCOM_COLORS.text,
    caption: HERCOM_COLORS.textSecondary,
    border: HERCOM_COLORS.border,
  },
};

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

function SafetyFactCard({ fact }: { fact: SafetyFact }) {
  const surface = FACT_SURFACE[fact.tone];
  return (
    <View
      accessible
      accessibilityLabel={`${fact.label}: ${fact.value}. ${fact.caption}`}
      style={{
        flex: 1,
        minWidth: 0,
        minHeight: 144,
        borderRadius: 16,
        backgroundColor: surface.background,
        borderWidth: 1,
        borderColor: surface.border,
        padding: 14,
        justifyContent: "flex-start",
      }}
    >
      <Text
        numberOfLines={2}
        style={{
          minHeight: 36,
          fontFamily: POPPINS.medium,
          fontSize: 13,
          lineHeight: 18,
          color: surface.label,
        }}
      >
        {fact.label}
      </Text>
      <Text
        adjustsFontSizeToFit
        numberOfLines={1}
        style={{
          marginTop: 8,
          fontFamily: POPPINS.bold,
          fontSize: 26,
          lineHeight: 32,
          color: surface.value,
          fontVariant: ["tabular-nums"],
        }}
      >
        {fact.value}
      </Text>
      <Text
        style={{
          marginTop: 6,
          fontFamily: POPPINS.medium,
          fontSize: 12,
          lineHeight: 16,
          color: surface.caption,
        }}
      >
        {fact.caption}
      </Text>
    </View>
  );
}

export function HomeSafetySection({ commercialBaseUrl }: { commercialBaseUrl: string }) {
  const factRows = [SAFETY_FACTS.slice(0, 2), SAFETY_FACTS.slice(2, 4)];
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

        <View style={{ paddingHorizontal: 14, paddingTop: 14, paddingBottom: 16, gap: 10 }}>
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
          {factRows.map((row) => (
            <View
              key={row.map((fact) => fact.key).join("-")}
              style={{ flexDirection: "row", gap: 10 }}
            >
              {row.map((fact) => (
                <SafetyFactCard key={fact.key} fact={fact} />
              ))}
            </View>
          ))}

          <TouchableOpacity
            activeOpacity={0.88}
            onPress={() => {
              void Linking.openURL(`${commercialBaseUrl}/cuidando-vidas`);
            }}
            accessibilityRole="link"
            accessibilityLabel="Infórmame más sobre cuidar vidas"
            style={{ marginTop: 6 }}
          >
            <View
              style={{
                height: 48,
                borderRadius: 14,
                backgroundColor: HERCOM_COLORS.primary,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Text
                style={{
                  fontFamily: POPPINS.semibold,
                  fontSize: 15,
                  color: HERCOM_COLORS.white,
                }}
              >
                Infórmame más
              </Text>
            </View>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}
