import {
  Linking,
  Pressable,
  Share,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import {
  Gavel,
  IdCard,
  ReceiptText,
  Warehouse,
  type LucideIcon,
} from "lucide-react-native";
import Svg, {
  Defs,
  LinearGradient,
  RadialGradient,
  Rect,
  Stop,
} from "react-native-svg";
import { ALERT_SCALE, ICON, POPPINS } from "../../constants/theme";
import { AppIcon } from "../icons/AppIcon";

/** Misma raya de alerta en las 4 tarjetas de consecuencias. */
const CONSEQUENCE_STRIPE = ALERT_SCALE.danger.solid;

type ConsequenceCardConfig = {
  title: string;
  accessibilityLabel: string;
  icon: LucideIcon;
};

const CONSEQUENCE_CARDS: ConsequenceCardConfig[] = [
  {
    title: "Retención de tu vehículo",
    accessibilityLabel: "Retención de tu vehículo.",
    icon: Warehouse,
  },
  {
    title: "Suspensión de brevete",
    accessibilityLabel: "Suspensión de brevete.",
    icon: IdCard,
  },
  {
    title: "Multa hasta S/ 5,500",
    accessibilityLabel: "Multa hasta cinco mil quinientos soles.",
    icon: ReceiptText,
  },
  {
    title: "Cárcel por muchos años",
    accessibilityLabel: "Cárcel por muchos años.",
    icon: Gavel,
  },
];

function DeepBlueCardBackground() {
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Svg width="100%" height="100%" preserveAspectRatio="none">
        <Defs>
          <LinearGradient id="flightyBlueBg" x1="10%" y1="0%" x2="50%" y2="100%">
            <Stop offset="0%" stopColor="#070B14" />
            <Stop offset="45%" stopColor="#111E42" />
            <Stop offset="82%" stopColor="#1D4ED8" />
            <Stop offset="100%" stopColor="#2563EB" />
          </LinearGradient>
          <RadialGradient
            id="flightyBlueGlow"
            cx="24%"
            cy="96%"
            rx="72%"
            ry="58%"
            fx="24%"
            fy="96%"
          >
            <Stop offset="0%" stopColor="#3B82F6" stopOpacity={0.48} />
            <Stop offset="55%" stopColor="#1D4ED8" stopOpacity={0.18} />
            <Stop offset="100%" stopColor="#070B14" stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#flightyBlueBg)" />
        <Rect width="100%" height="100%" fill="url(#flightyBlueGlow)" />
      </Svg>
    </View>
  );
}

function DarkCrimsonCardBackground() {
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Svg width="100%" height="100%" preserveAspectRatio="none">
        <Defs>
          <LinearGradient id="flightyRedBg" x1="0%" y1="0%" x2="100%" y2="100%">
            <Stop offset="0%" stopColor="#B91C1C" />
            <Stop offset="55%" stopColor="#5C1111" />
            <Stop offset="100%" stopColor="#1A0909" />
          </LinearGradient>
          <RadialGradient
            id="flightyRedGlow"
            cx="12%"
            cy="14%"
            rx="65%"
            ry="65%"
            fx="12%"
            fy="14%"
          >
            <Stop offset="0%" stopColor="#DC2626" stopOpacity={0.4} />
            <Stop offset="60%" stopColor="#7F1D1D" stopOpacity={0.12} />
            <Stop offset="100%" stopColor="#1A0909" stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#flightyRedBg)" />
        <Rect width="100%" height="100%" fill="url(#flightyRedGlow)" />
      </Svg>
    </View>
  );
}

function GlassConsequenceBackground({ id }: { id: string }) {
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Svg width="100%" height="100%" preserveAspectRatio="none">
        <Defs>
          <LinearGradient
            id={`${id}GlassBg`}
            x1="0%"
            y1="0%"
            x2="88%"
            y2="100%"
          >
            <Stop offset="0%" stopColor="#E8EAF4" />
            <Stop offset="48%" stopColor="#ECECF7" />
            <Stop offset="100%" stopColor="#F4F5FB" />
          </LinearGradient>
          <RadialGradient
            id={`${id}GlassSheen`}
            cx="92%"
            cy="8%"
            rx="55%"
            ry="45%"
          >
            <Stop offset="0%" stopColor="#FFFFFF" stopOpacity={0.55} />
            <Stop offset="100%" stopColor="#FFFFFF" stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect width="100%" height="100%" fill={`url(#${id}GlassBg)`} />
        <Rect width="100%" height="100%" fill={`url(#${id}GlassSheen)`} />
      </Svg>
    </View>
  );
}

function GlassActionBar({
  label,
  onPress,
}: {
  label: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="link"
      accessibilityLabel={label}
    >
      {({ pressed }) => (
        <View
          style={[
            styles.glassActionBar,
            pressed ? styles.glassActionBarPressed : null,
          ]}
        >
          <Text style={styles.glassActionText} numberOfLines={1}>
            {label}
          </Text>
          <Ionicons
            name="chevron-forward"
            size={16}
            color="rgba(255, 255, 255, 0.78)"
          />
        </View>
      )}
    </Pressable>
  );
}

function CardShareIcon({
  light,
  onPress,
  accessibilityLabel,
}: {
  light: boolean;
  onPress: () => void;
  accessibilityLabel: string;
}) {
  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.7}
      hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={styles.cardShareButton}
    >
      <Ionicons
        name="share-outline"
        size={18}
        color={light ? "rgba(255, 255, 255, 0.78)" : "rgba(55, 65, 81, 0.55)"}
      />
    </TouchableOpacity>
  );
}

function ConsequenceGlassCard({
  card,
  index,
  onShare,
}: {
  card: ConsequenceCardConfig;
  index: number;
  onShare: () => void;
}) {
  const gradId = `consequence-${index}`;
  return (
    <View
      accessible
      accessibilityLabel={card.accessibilityLabel}
      style={[styles.glassConsequenceCard, { borderLeftColor: CONSEQUENCE_STRIPE }]}
    >
      <GlassConsequenceBackground id={gradId} />
      <View style={styles.glassConsequenceBody}>
        <View style={styles.glassConsequenceTop}>
          <View style={styles.glassConsequenceIcon}>
            <AppIcon icon={card.icon} size={ICON.size.sm} color="#374151" />
          </View>
          <CardShareIcon
            light={false}
            onPress={onShare}
            accessibilityLabel={`Compartir: ${card.title}`}
          />
        </View>
        <Text style={styles.glassConsequenceTitle} numberOfLines={3}>
          {card.title}
        </Text>
      </View>
    </View>
  );
}

/**
 * Sección de seguridad vial en el home del cliente (M-C01.E19–E20).
 */
export function HomeSafetySection({
  commercialBaseUrl,
  horizontalPadding = 16,
}: {
  commercialBaseUrl: string;
  horizontalPadding?: number;
}) {
  const campaignUrl = `${commercialBaseUrl}/cuidando-vidas`;

  function openCampaign() {
    void Linking.openURL(campaignUrl);
  }

  function shareCampaign() {
    void Share.share({
      message: `Cuidamos de ti y de tu familia. En Perú se registran 8 muertes diarias en accidentes de tránsito. Pide un chofer de reemplazo con Hercom: ${campaignUrl}`,
      url: campaignUrl,
    });
  }

  return (
    <View
      style={[
        styles.sectionCanvas,
        {
          marginHorizontal: -horizontalPadding,
          paddingHorizontal: horizontalPadding,
        },
      ]}
    >
      <View style={styles.headerRow}>
        <Text style={styles.headerTitle} numberOfLines={2}>
          Cuidamos de ti y de tu familia
        </Text>
        <TouchableOpacity
          onPress={shareCampaign}
          activeOpacity={0.75}
          accessibilityRole="button"
          accessibilityLabel="Compartir campaña de seguridad Hercom"
          style={styles.headerShareButton}
        >
          <Ionicons name="share-outline" size={20} color="#111111" />
        </TouchableOpacity>
      </View>

      {/* Tarjeta roja — primero */}
      <View style={[styles.bentoCard, styles.darkCardBorder]}>
        <DarkCrimsonCardBackground />
        <View style={styles.cardBody}>
          <View style={styles.redTopRow}>
            <Text
              style={styles.redGiantNumber}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.75}
            >
              8
            </Text>
            <CardShareIcon
              light
              onPress={shareCampaign}
              accessibilityLabel="Compartir alerta de seguridad vial"
            />
          </View>

          <View style={styles.redTextBlock}>
            <Text style={styles.redTitle}>muertes diarias</Text>
            <Text style={styles.redSubtitle}>
              Piensa antes de tomar el volante
            </Text>
          </View>

          <GlassActionBar
            label="Ver campaña Cuidando Vidas"
            onPress={openCampaign}
          />
        </View>
      </View>

      {/* Tarjeta azul */}
      <View style={[styles.bentoCard, styles.darkCardBorder]}>
        <DeepBlueCardBackground />
        <View style={styles.cardBody}>
          <View style={styles.cardTopHeader}>
            <View style={styles.cardTitleColumn}>
              <Text style={styles.blueCardTitle} numberOfLines={3}>
                TU VIAJE SEGURO ES NUESTRA PRIORIDAD
              </Text>
            </View>
            <CardShareIcon
              light
              onPress={shareCampaign}
              accessibilityLabel="Compartir estadísticas de seguridad"
            />
          </View>

          <View style={styles.twoColRow}>
            <View style={styles.metricCol}>
              <Text style={styles.darkMetricLabel} numberOfLines={1}>
                FALLECIDOS 2025
              </Text>
              <Text
                style={styles.darkMetricBig}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.75}
              >
                2,979
              </Text>
            </View>

            <View style={styles.metricCol}>
              <Text style={styles.darkMetricLabel} numberOfLines={1}>
                FALLECIDOS 2026
              </Text>
              <Text
                style={styles.darkMetricBig}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.75}
              >
                2,664
              </Text>
            </View>
          </View>

          <GlassActionBar label="Infórmame más" onPress={openCampaign} />
        </View>
      </View>

      <Text style={styles.consequencesSectionLabel}>
        Piensa antes de tomar el volante
      </Text>

      {/* 4 consecuencias — glass celeste */}
      <View style={styles.consequenceStack}>
        {CONSEQUENCE_CARDS.map((card, index) => (
          <ConsequenceGlassCard
            key={card.title}
            card={card}
            index={index}
            onShare={shareCampaign}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  sectionCanvas: {
    backgroundColor: "#F5F5F7",
    paddingTop: 20,
    paddingBottom: 22,
    borderTopWidth: 1,
    borderTopColor: "#E8E8EE",
    gap: 14,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  headerTitle: {
    flex: 1,
    fontFamily: POPPINS.bold,
    fontSize: 24,
    lineHeight: 30,
    letterSpacing: -0.5,
    color: "#111111",
  },
  headerShareButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E5E7EB",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000000",
    shadowOpacity: 0.06,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  bentoCard: {
    borderRadius: 24,
    overflow: "hidden",
    borderWidth: 1,
  },
  darkCardBorder: {
    borderColor: "rgba(255, 255, 255, 0.16)",
    backgroundColor: "#0B1224",
    shadowColor: "#070B14",
    shadowOpacity: 0.18,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 5,
  },
  cardBody: {
    padding: 18,
    gap: 16,
  },
  cardTopHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 10,
  },
  cardTitleColumn: {
    flex: 1,
    minWidth: 0,
  },
  cardShareButton: {
    width: 30,
    height: 30,
    alignItems: "center",
    justifyContent: "center",
  },
  blueCardTitle: {
    fontFamily: POPPINS.bold,
    fontSize: 13,
    lineHeight: 18,
    letterSpacing: 0.8,
    color: "#FFFFFF",
  },
  twoColRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 14,
  },
  metricCol: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },
  darkMetricLabel: {
    fontFamily: POPPINS.semibold,
    fontSize: 10,
    lineHeight: 14,
    letterSpacing: 1,
    color: "rgba(255, 255, 255, 0.65)",
  },
  darkMetricBig: {
    fontFamily: POPPINS.bold,
    fontSize: 32,
    lineHeight: 38,
    letterSpacing: -0.8,
    color: "#FFFFFF",
    fontVariant: ["tabular-nums"],
  },
  glassActionBar: {
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    backgroundColor: "rgba(255, 255, 255, 0.08)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.14)",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  glassActionBarPressed: {
    backgroundColor: "rgba(255, 255, 255, 0.16)",
  },
  glassActionText: {
    flex: 1,
    fontFamily: POPPINS.medium,
    fontSize: 13,
    lineHeight: 18,
    color: "#FFFFFF",
  },
  redTopRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
  },
  redGiantNumber: {
    fontFamily: POPPINS.bold,
    fontSize: 44,
    lineHeight: 48,
    letterSpacing: -1,
    color: "#FFFFFF",
    fontVariant: ["tabular-nums"],
  },
  redTextBlock: {
    gap: 4,
    marginTop: -6,
  },
  redTitle: {
    fontFamily: POPPINS.semibold,
    fontSize: 15,
    lineHeight: 20,
    color: "#FFFFFF",
  },
  redSubtitle: {
    fontFamily: POPPINS.regular,
    fontSize: 12,
    lineHeight: 17,
    color: "rgba(255, 255, 255, 0.62)",
  },
  consequenceStack: {
    gap: 12,
  },
  glassConsequenceCard: {
    borderRadius: 22,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "rgba(209, 213, 219, 0.85)",
    borderLeftWidth: 4,
    backgroundColor: "#ECECF7",
    shadowColor: "#94A3B8",
    shadowOpacity: 0.12,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  glassConsequenceBody: {
    paddingHorizontal: 18,
    paddingVertical: 16,
    gap: 4,
  },
  glassConsequenceTop: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    marginBottom: 6,
  },
  glassConsequenceIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: "rgba(255, 255, 255, 0.72)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.9)",
    alignItems: "center",
    justifyContent: "center",
  },
  consequencesSectionLabel: {
    fontFamily: POPPINS.medium,
    fontSize: 13,
    lineHeight: 18,
    color: "#6B7280",
    marginTop: 2,
    marginBottom: -4,
  },
  glassConsequenceTitle: {
    fontFamily: POPPINS.semibold,
    fontSize: 26,
    lineHeight: 32,
    letterSpacing: -0.5,
    color: "#111827",
  },
});