import { useState } from "react";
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
import {
  ALERT_SCALE,
  HERCOM_COLORS,
  ICON,
  POPPINS,
  type AlertLevel,
} from "../../constants/theme";
import { AppIcon } from "../icons/AppIcon";

type PeriodFilter = "all" | "2026" | "2025";

type ConsequenceRowConfig = {
  title: string;
  accessibilityLabel: string;
  level: AlertLevel;
  icon: LucideIcon;
};

const PERIOD_TABS: { key: PeriodFilter; label: string }[] = [
  { key: "all", label: "General" },
  { key: "2026", label: "2026" },
  { key: "2025", label: "2025" },
];

const CONSEQUENCE_ROWS: ConsequenceRowConfig[] = [
  {
    title: "Retención de tu vehículo",
    accessibilityLabel: "Retención de tu vehículo.",
    level: "caution",
    icon: Warehouse,
  },
  {
    title: "Suspensión de brevete",
    accessibilityLabel: "Suspensión de brevete.",
    level: "warning",
    icon: IdCard,
  },
  {
    title: "Multa hasta S/ 5,500",
    accessibilityLabel: "Multa hasta cinco mil quinientos soles.",
    level: "danger",
    icon: ReceiptText,
  },
  {
    title: "Cárcel por muchos años",
    accessibilityLabel: "Cárcel por muchos años.",
    level: "critical",
    icon: Gavel,
  },
];

const HERO_METRICS: Record<
  PeriodFilter,
  {
    leftLabel: string;
    leftValue: string;
    leftSub: string;
    rightLabel: string;
    rightValue: string;
    rightSub: string;
    periodTag: string;
  }
> = {
  all: {
    leftLabel: "FALLECIDOS 2025",
    leftValue: "2,979",
    leftSub: "Cifra anual Perú",
    rightLabel: "FALLECIDOS 2026",
    rightValue: "2,664",
    rightSub: "Acumulado del año",
    periodTag: "HERCOM · PERÚ · SEGURIDAD VIAL",
  },
  "2026": {
    leftLabel: "FALLECIDOS 2026",
    leftValue: "2,664",
    leftSub: "Víctimas en carretera",
    rightLabel: "PROMEDIO DIARIO",
    rightValue: "8 / día",
    rightSub: "Vidas perdidas cada día",
    periodTag: "REPORTE 2026 · PERÚ · SEGURIDAD VIAL",
  },
  "2025": {
    leftLabel: "FALLECIDOS 2025",
    leftValue: "2,979",
    leftSub: "Total anual registrado",
    rightLabel: "PROMEDIO DIARIO",
    rightValue: "8 / día",
    rightSub: "Vidas perdidas cada día",
    periodTag: "REPORTE 2025 · PERÚ · SEGURIDAD VIAL",
  },
};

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

function SoftLavenderCardBackground() {
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Svg width="100%" height="100%" preserveAspectRatio="none">
        <Defs>
          <LinearGradient
            id="flightyLavenderBg"
            x1="0%"
            y1="0%"
            x2="100%"
            y2="100%"
          >
            <Stop offset="0%" stopColor="#ECECF7" />
            <Stop offset="100%" stopColor="#F5F5FC" />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#flightyLavenderBg)" />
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
        color={light ? "rgba(255, 255, 255, 0.78)" : "rgba(17, 24, 39, 0.6)"}
      />
    </TouchableOpacity>
  );
}

function ConsequenceRow({ row }: { row: ConsequenceRowConfig }) {
  const accent = ALERT_SCALE[row.level].solid;
  return (
    <View
      accessible
      accessibilityLabel={row.accessibilityLabel}
      style={styles.consequenceRow}
    >
      <View
        style={[
          styles.consequenceIconWell,
          { borderLeftColor: accent },
        ]}
      >
        <AppIcon icon={row.icon} size={ICON.size.sm} color="#111827" />
      </View>
      <Text style={styles.consequenceTitle} numberOfLines={2}>
        {row.title}
      </Text>
    </View>
  );
}

/**
 * Sección de seguridad vial en el home del cliente (M-C01.E19–E20).
 * Estética Bento tipo Flighty Passport con degradados nativos en react-native-svg.
 */
export function HomeSafetySection({
  commercialBaseUrl,
  horizontalPadding = 16,
}: {
  commercialBaseUrl: string;
  horizontalPadding?: number;
}) {
  const [period, setPeriod] = useState<PeriodFilter>("all");
  const campaignUrl = `${commercialBaseUrl}/cuidando-vidas`;
  const metrics = HERO_METRICS[period];

  function openCampaign() {
    void Linking.openURL(campaignUrl);
  }

  function shareCampaign() {
    void Share.share({
      message: `Tu viaje seguro es nuestra prioridad. En Perú se registran 8 muertes diarias en accidentes de tránsito. Pide un chofer de reemplazo con Hercom: ${campaignUrl}`,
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
      {/* Cabecera superior */}
      <View style={styles.headerRow}>
        <Text style={styles.headerTitle} numberOfLines={2}>
          Cuidamos de ti y tu familia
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

      {/* Tabs / Pills de filtro */}
      <View style={styles.tabsRow}>
        {PERIOD_TABS.map((tab) => {
          const active = tab.key === period;
          return (
            <Pressable
              key={tab.key}
              onPress={() => setPeriod(tab.key)}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              style={[styles.tabPill, active ? styles.tabPillActive : null]}
            >
              <Text
                style={[
                  styles.tabPillText,
                  active ? styles.tabPillTextActive : null,
                ]}
              >
                {tab.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Tarjeta 1 — Azul profundo (Flighty Passport hero) */}
      <View style={[styles.bentoCard, styles.darkCardBorder]}>
        <DeepBlueCardBackground />
        <View style={styles.cardBody}>
          <View style={styles.cardTopHeader}>
            <View style={styles.cardTitleColumn}>
              <Text style={styles.blueCardTitle} numberOfLines={2}>
                TU VIAJE SEGURO ES NUESTRA PRIORIDAD
              </Text>
              <Text style={styles.blueCardMicro} numberOfLines={1}>
                {metrics.periodTag}
              </Text>
            </View>
            <CardShareIcon
              light
              onPress={shareCampaign}
              accessibilityLabel="Compartir estadísticas de seguridad"
            />
          </View>

          {/* Fila superior de 2 columnas */}
          <View style={styles.twoColRow}>
            <View style={styles.metricCol}>
              <Text style={styles.darkMetricLabel} numberOfLines={1}>
                {metrics.leftLabel}
              </Text>
              <Text
                style={styles.darkMetricBig}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.75}
              >
                {metrics.leftValue}
              </Text>
              <Text style={styles.darkMetricSub} numberOfLines={1}>
                {metrics.leftSub}
              </Text>
            </View>

            <View style={styles.metricCol}>
              <Text style={styles.darkMetricLabel} numberOfLines={1}>
                {metrics.rightLabel}
              </Text>
              <Text
                style={styles.darkMetricBig}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.75}
              >
                {metrics.rightValue}
              </Text>
              <Text style={styles.darkMetricSub} numberOfLines={1}>
                {metrics.rightSub}
              </Text>
            </View>
          </View>

          {/* Fila inferior de 3 columnas */}
          <View style={styles.threeColRow}>
            <View style={styles.compactCol}>
              <Text style={styles.darkMetricLabel} numberOfLines={1}>
                PROMEDIO
              </Text>
              <Text
                style={styles.darkMetricCompact}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.8}
              >
                8 / día
              </Text>
            </View>
            <View style={styles.compactCol}>
              <Text style={styles.darkMetricLabel} numberOfLines={1}>
                MULTA MÁX.
              </Text>
              <Text
                style={styles.darkMetricCompact}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.8}
              >
                S/ 5,500
              </Text>
            </View>
            <View style={styles.compactCol}>
              <Text style={styles.darkMetricLabel} numberOfLines={1}>
                CHOFERES
              </Text>
              <Text
                style={styles.darkMetricCompact}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.8}
              >
                24/7
              </Text>
            </View>
          </View>

          <GlassActionBar label="Infórmame más" onPress={openCampaign} />
        </View>
      </View>

      {/* Tarjeta 2 — Rojo carmesí oscuro */}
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
              Piensa antes de tomar el volante · Tu familia te espera en casa
            </Text>
          </View>

          <GlassActionBar
            label="Ver campaña Cuidando Vidas"
            onPress={openCampaign}
          />
        </View>
      </View>

      {/* Tarjeta 3 — Clara lavanda/gris suave (consecuencias) */}
      <View style={[styles.bentoCard, styles.lightCardBorder]}>
        <SoftLavenderCardBackground />
        <View style={styles.cardBody}>
          <View style={styles.cardTopHeader}>
            <View style={styles.cardTitleColumn}>
              <Text style={styles.lavenderLabel} numberOfLines={1}>
                Piensa antes de tomar el volante
              </Text>
              <Text
                style={styles.lavenderHero}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.78}
              >
                Hasta S/ 5,500
              </Text>
              <Text style={styles.lavenderSub} numberOfLines={2}>
                4 consecuencias de manejar bajo los efectos del alcohol
              </Text>
            </View>
            <CardShareIcon
              light={false}
              onPress={shareCampaign}
              accessibilityLabel="Compartir consecuencias legales"
            />
          </View>

          <View style={styles.consequenceList}>
            {CONSEQUENCE_ROWS.map((row, index) => (
              <View key={row.title}>
                <ConsequenceRow row={row} />
                {index < CONSEQUENCE_ROWS.length - 1 ? (
                  <View style={styles.lavenderDivider} />
                ) : null}
              </View>
            ))}
          </View>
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
  tabsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  tabPill: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: "transparent",
  },
  tabPillActive: {
    backgroundColor: "#FFFFFF",
    shadowColor: "#000000",
    shadowOpacity: 0.08,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  tabPillText: {
    fontFamily: POPPINS.semibold,
    fontSize: 13,
    lineHeight: 17,
    color: "#6B7280",
  },
  tabPillTextActive: {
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
  lightCardBorder: {
    borderColor: "#E5E7EB",
    backgroundColor: "#EFEFF8",
    shadowColor: "#0F172A",
    shadowOpacity: 0.06,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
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
    gap: 3,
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
  blueCardMicro: {
    fontFamily: POPPINS.medium,
    fontSize: 10,
    lineHeight: 14,
    letterSpacing: 0.9,
    color: "rgba(255, 255, 255, 0.6)",
  },
  twoColRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 14,
  },
  metricCol: {
    flex: 1,
    minWidth: 0,
    gap: 2,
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
  darkMetricSub: {
    fontFamily: POPPINS.regular,
    fontSize: 12,
    lineHeight: 16,
    color: "rgba(255, 255, 255, 0.6)",
  },
  threeColRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    paddingTop: 2,
  },
  compactCol: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  darkMetricCompact: {
    fontFamily: POPPINS.bold,
    fontSize: 20,
    lineHeight: 25,
    letterSpacing: -0.3,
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
    gap: 3,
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
  lavenderLabel: {
    fontFamily: POPPINS.medium,
    fontSize: 13,
    lineHeight: 18,
    color: "#4B5563",
  },
  lavenderHero: {
    fontFamily: POPPINS.semibold,
    fontSize: 30,
    lineHeight: 36,
    letterSpacing: -0.6,
    color: "#111827",
    fontVariant: ["tabular-nums"],
  },
  lavenderSub: {
    fontFamily: POPPINS.regular,
    fontSize: 12,
    lineHeight: 16,
    color: "#6B7280",
  },
  consequenceList: {
    backgroundColor: "rgba(255, 255, 255, 0.68)",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "rgba(17, 24, 39, 0.06)",
    paddingHorizontal: 12,
    paddingVertical: 2,
  },
  consequenceRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 11,
  },
  consequenceIconWell: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: HERCOM_COLORS.white,
    borderLeftWidth: 3,
    alignItems: "center",
    justifyContent: "center",
  },
  consequenceTitle: {
    flex: 1,
    minWidth: 0,
    fontFamily: POPPINS.semibold,
    fontSize: 14,
    lineHeight: 19,
    color: "#111827",
  },
  lavenderDivider: {
    height: 1,
    backgroundColor: "rgba(17, 24, 39, 0.07)",
  },
});
