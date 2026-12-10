import { Linking, Pressable, StyleSheet, Text, View } from "react-native";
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

const CONSEQUENCE_STRIPE = ALERT_SCALE.danger.solid;

type ConsequenceItem = {
  title: string;
  accessibilityLabel: string;
  icon: LucideIcon;
};

const CONSEQUENCE_ITEMS: ConsequenceItem[] = [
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

const CONSEQUENCE_GRID_ROWS = [
  CONSEQUENCE_ITEMS.slice(0, 2),
  CONSEQUENCE_ITEMS.slice(2, 4),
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

function BlueConsequenceCell({ item }: { item: ConsequenceItem }) {
  return (
    <View
      accessible
      accessibilityLabel={item.accessibilityLabel}
      style={styles.blueConsequenceCell}
    >
      <View style={styles.blueConsequenceIcon}>
        <AppIcon icon={item.icon} size={ICON.size.sm} color="#FFFFFF" />
      </View>
      <Text style={styles.blueConsequenceTitle} numberOfLines={3}>
        {item.title}
      </Text>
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
      <Text style={styles.headerTitle} numberOfLines={2}>
        Cuidamos de ti y de tu familia
      </Text>

      <View style={[styles.bentoCard, styles.darkCardBorder]}>
        <DarkCrimsonCardBackground />
        <View style={styles.cardBody}>
          <Text
            style={styles.redGiantNumber}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.75}
          >
            8
          </Text>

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

      <View style={[styles.bentoCard, styles.darkCardBorder]}>
        <DeepBlueCardBackground />
        <View style={styles.cardBody}>
          <Text style={styles.blueCardTitle} numberOfLines={3}>
            TU VIAJE SEGURO ES NUESTRA PRIORIDAD
          </Text>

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

          <View style={styles.blueConsequencesBlock}>
            <Text style={styles.blueConsequencesHeading}>
              Piensa antes de tomar el volante
            </Text>
            {CONSEQUENCE_GRID_ROWS.map((row) => (
              <View
                key={row.map((item) => item.title).join("-")}
                style={styles.blueConsequenceRow}
              >
                {row.map((item) => (
                  <View key={item.title} style={styles.blueConsequenceCol}>
                    <BlueConsequenceCell item={item} />
                  </View>
                ))}
              </View>
            ))}
          </View>

          <GlassActionBar label="Infórmame más" onPress={openCampaign} />
        </View>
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
  headerTitle: {
    fontFamily: POPPINS.bold,
    fontSize: 24,
    lineHeight: 30,
    letterSpacing: -0.5,
    color: "#111111",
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
  blueConsequencesBlock: {
    gap: 8,
  },
  blueConsequencesHeading: {
    fontFamily: POPPINS.semibold,
    fontSize: 12,
    lineHeight: 16,
    color: "rgba(255, 255, 255, 0.72)",
  },
  blueConsequenceRow: {
    flexDirection: "row",
    alignItems: "stretch",
    gap: 8,
  },
  blueConsequenceCol: {
    flex: 1,
    minWidth: 0,
  },
  blueConsequenceCell: {
    flex: 1,
    minHeight: 92,
    borderRadius: 14,
    paddingHorizontal: 10,
    paddingVertical: 10,
    gap: 8,
    backgroundColor: "rgba(255, 255, 255, 0.08)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.14)",
    borderLeftWidth: 3,
    borderLeftColor: CONSEQUENCE_STRIPE,
  },
  blueConsequenceIcon: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: "rgba(255, 255, 255, 0.12)",
    alignItems: "center",
    justifyContent: "center",
  },
  blueConsequenceTitle: {
    fontFamily: POPPINS.semibold,
    fontSize: 12.5,
    lineHeight: 17,
    color: "#FFFFFF",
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
});