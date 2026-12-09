import { Image, Linking, Pressable, Text, View } from "react-native";
import {
  Gavel,
  IdCard,
  ReceiptText,
  TriangleExclamationPoint,
  Warehouse,
  type LucideIcon,
} from "lucide-react-native";
import Svg, { Line } from "react-native-svg";
import {
  ALERT_SCALE,
  BLUE_ROLES,
  ELEVATION,
  HERCOM_COLORS,
  ICON,
  POPPINS,
  RADIUS,
  type AlertLevel,
} from "../../constants/theme";
import { SAFETY_PRIORITY_PHOTO } from "../../constants/homeAssets";
import { AppIcon } from "../icons/AppIcon";

const BENTO_GRID_CELL = 18;

/** Retícula tenue sobre la superficie de contraste; textura, no color. */
function BentoGrid() {
  const verticalLines = Array.from({ length: 14 }, (_, index) => index);
  const horizontalLines = Array.from({ length: 10 }, (_, index) => index);

  return (
    <View
      pointerEvents="none"
      style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }}
    >
      <Svg width="100%" height="100%" style={{ position: "absolute", opacity: 0.55 }}>
        {verticalLines.map((index) => (
          <Line
            key={`v-${index}`}
            x1={index * BENTO_GRID_CELL}
            y1={0}
            x2={index * BENTO_GRID_CELL}
            y2={220}
            stroke={BLUE_ROLES.contrastBorder}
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
            stroke={BLUE_ROLES.contrastBorder}
            strokeWidth={1}
          />
        ))}
      </Svg>
    </View>
  );
}

function FatalityStat({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ flex: 1, justifyContent: "center", gap: 4 }}>
      <Text
        style={{
          fontFamily: POPPINS.medium,
          fontSize: 12,
          lineHeight: 16,
          color: BLUE_ROLES.onContrastMuted,
        }}
      >
        {label}
      </Text>
      <Text
        style={{
          fontFamily: POPPINS.bold,
          fontSize: 28,
          lineHeight: 32,
          color: BLUE_ROLES.onContrast,
          fontVariant: ["tabular-nums"],
        }}
      >
        {value}
      </Text>
    </View>
  );
}

/** Bloque de estadísticas: superficie de contraste (no interactiva). */
function FatalitiesBentoCard() {
  return (
    <View
      style={{
        borderRadius: RADIUS.tile,
        backgroundColor: BLUE_ROLES.contrast,
        borderWidth: 1,
        borderColor: BLUE_ROLES.contrastBorder,
        padding: 16,
        overflow: "hidden",
      }}
    >
      <BentoGrid />

      <View style={{ gap: 14 }}>
        <View
          style={{
            alignSelf: "flex-start",
            flexDirection: "row",
            alignItems: "center",
            gap: 6,
            maxWidth: "100%",
            paddingHorizontal: 10,
            paddingVertical: 6,
            borderRadius: RADIUS.pill,
            backgroundColor: BLUE_ROLES.contrastRaised,
            borderWidth: 1,
            borderColor: BLUE_ROLES.contrastBorder,
          }}
        >
          <AppIcon
            icon={TriangleExclamationPoint}
            size={14}
            color={ALERT_SCALE.caution.border}
          />
          <Text
            style={{
              flexShrink: 1,
              fontFamily: POPPINS.medium,
              fontSize: 11,
              lineHeight: 15,
              color: BLUE_ROLES.onContrastMuted,
            }}
          >
            Promedio de víctimas anuales por país
          </Text>
        </View>

        <View style={{ flexDirection: "row", alignItems: "stretch", minHeight: 72 }}>
          <FatalityStat label="Fallecidos 2025" value="2,979" />
          <View
            style={{
              width: 1,
              marginHorizontal: 12,
              backgroundColor: BLUE_ROLES.contrastBorder,
            }}
          />
          <FatalityStat label="Fallecidos 2026" value="2,664" />
        </View>

        <View
          style={{
            paddingHorizontal: 12,
            paddingVertical: 10,
            borderRadius: RADIUS.control,
            backgroundColor: BLUE_ROLES.contrastRaised,
            borderWidth: 1,
            borderColor: BLUE_ROLES.contrastBorder,
          }}
        >
          <Text
            style={{
              fontFamily: POPPINS.medium,
              fontSize: 12,
              lineHeight: 17,
              color: BLUE_ROLES.onContrastMuted,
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

type ConsequenceCardConfig = {
  message: string;
  accessibilityLabel: string;
  level: AlertLevel;
  icon: LucideIcon;
};

/** De menor a mayor gravedad: el color avanza ámbar → naranja → rojo → carmesí. */
const CONSEQUENCE_CARDS: ConsequenceCardConfig[] = [
  {
    message: "Retención de tu vehículo.",
    accessibilityLabel: "Retención de tu vehículo.",
    level: "caution",
    icon: Warehouse,
  },
  {
    message: "Suspensión de brevete.",
    accessibilityLabel: "Suspensión de brevete.",
    level: "warning",
    icon: IdCard,
  },
  {
    message: "Multa hasta S/ 5,500",
    accessibilityLabel: "Multa hasta cinco mil quinientos soles.",
    level: "danger",
    icon: ReceiptText,
  },
  {
    message: "Cárcel por muchos años",
    accessibilityLabel: "Cárcel por muchos años.",
    level: "critical",
    icon: Gavel,
  },
];

const CONSEQUENCE_CARD_MIN_HEIGHT = 112;
const CONSEQUENCE_BADGE_SIZE = 36;

function ConsequenceCard({ card }: { card: ConsequenceCardConfig }) {
  const tone = ALERT_SCALE[card.level];
  return (
    <View
      accessible
      accessibilityLabel={card.accessibilityLabel}
      style={{
        flex: 1,
        minWidth: 0,
        minHeight: CONSEQUENCE_CARD_MIN_HEIGHT,
        borderRadius: RADIUS.tile,
        backgroundColor: tone.surface,
        borderWidth: 1,
        borderColor: tone.border,
        padding: 12,
        gap: 10,
      }}
    >
      <View
        style={{
          width: CONSEQUENCE_BADGE_SIZE,
          height: CONSEQUENCE_BADGE_SIZE,
          borderRadius: CONSEQUENCE_BADGE_SIZE / 2,
          backgroundColor: tone.solid,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <AppIcon icon={card.icon} size={ICON.size.md} color={tone.onSolid} />
      </View>
      <Text
        numberOfLines={3}
        style={{
          fontFamily: POPPINS.bold,
          fontSize: 14,
          lineHeight: 19,
          color: tone.text,
        }}
      >
        {card.message}
      </Text>
    </View>
  );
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
            <ConsequenceCard key={card.message} card={card} />
          ))}
        </View>
      ))}
    </View>
  );
}

/** CTA de la sección: es una acción, así que usa el azul de acción (no el de contraste). */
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
            borderRadius: RADIUS.control,
            paddingVertical: 14,
            paddingHorizontal: 20,
            backgroundColor: pressed ? BLUE_ROLES.actionPressed : BLUE_ROLES.action,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Text
            style={{
              fontFamily: POPPINS.semibold,
              fontSize: 15,
              lineHeight: 20,
              color: BLUE_ROLES.onAction,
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
          borderRadius: RADIUS.card,
          backgroundColor: HERCOM_COLORS.white,
          borderWidth: 1,
          borderColor: HERCOM_COLORS.border,
          overflow: "hidden",
          ...ELEVATION.card,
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
