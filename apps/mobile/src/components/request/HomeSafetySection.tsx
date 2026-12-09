import { Linking, Pressable, Text, View } from "react-native";
import {
  ArrowRight,
  Gavel,
  IdCard,
  ReceiptText,
  Warehouse,
  type LucideIcon,
} from "lucide-react-native";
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
import { AppIcon } from "../icons/AppIcon";

const ICON_WELL_SIZE = 40;
const ROW_DIVIDER = { height: 1, backgroundColor: HERCOM_COLORS.border };

/** Recuadro de icono estilo Figma «Recent / Saved places» (#F2F2EF). */
function IconWell({
  icon,
  accent,
}: {
  icon: LucideIcon;
  /** Borde izquierdo de severidad; no pinta toda la fila. */
  accent: string;
}) {
  return (
    <View
      style={{
        width: ICON_WELL_SIZE,
        height: ICON_WELL_SIZE,
        borderRadius: RADIUS.control,
        backgroundColor: HERCOM_COLORS.surfaceMuted,
        alignItems: "center",
        justifyContent: "center",
        borderLeftWidth: 3,
        borderLeftColor: accent,
      }}
    >
      <AppIcon icon={icon} size={ICON.size.md} color={HERCOM_COLORS.text} />
    </View>
  );
}

type ConsequenceRowConfig = {
  title: string;
  accessibilityLabel: string;
  level: AlertLevel;
  icon: LucideIcon;
};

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

function ConsequenceRow({ row }: { row: ConsequenceRowConfig }) {
  const accent = ALERT_SCALE[row.level].solid;
  return (
    <View
      accessible
      accessibilityLabel={row.accessibilityLabel}
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
        paddingVertical: 12,
      }}
    >
      <IconWell icon={row.icon} accent={accent} />
      <Text
        style={{
          flex: 1,
          minWidth: 0,
          fontFamily: POPPINS.semibold,
          fontSize: 14.5,
          lineHeight: 19,
          color: HERCOM_COLORS.text,
        }}
      >
        {row.title}
      </Text>
    </View>
  );
}

function StatCell({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ flex: 1, alignItems: "center", gap: 2 }}>
      <Text
        style={{
          fontFamily: POPPINS.medium,
          fontSize: 11.5,
          lineHeight: 15,
          color: HERCOM_COLORS.textMuted,
          textAlign: "center",
        }}
      >
        {label}
      </Text>
      <Text
        style={{
          fontFamily: POPPINS.bold,
          fontSize: 20,
          lineHeight: 24,
          color: HERCOM_COLORS.text,
          fontVariant: ["tabular-nums"],
        }}
      >
        {value}
      </Text>
    </View>
  );
}

/**
 * Cabecera clara + datos compactos (patrón Figma «Upcoming»: tarjeta blanca,
 * caja gris suave, tipografía neutra — sin bloque navy ni foto).
 */
function SafetyIntroBlock() {
  return (
    <View style={{ gap: 12 }}>
      <Text
        style={{
          fontFamily: POPPINS.bold,
          fontSize: 17,
          lineHeight: 22,
          letterSpacing: -0.17,
          color: HERCOM_COLORS.text,
        }}
      >
        Tu viaje seguro es nuestro prioridad
      </Text>

      <View
        style={{
          borderRadius: RADIUS.control,
          backgroundColor: HERCOM_COLORS.surfaceMuted,
          borderWidth: 1,
          borderColor: HERCOM_COLORS.border,
          paddingVertical: 12,
          paddingHorizontal: 10,
          gap: 10,
        }}
      >
        <View style={{ flexDirection: "row", alignItems: "center" }}>
          <StatCell label="Fallecidos 2025" value="2,979" />
          <View style={{ width: 1, height: 36, backgroundColor: HERCOM_COLORS.borderStrong }} />
          <StatCell label="Fallecidos 2026" value="2,664" />
        </View>
        <Text
          style={{
            fontFamily: POPPINS.medium,
            fontSize: 12,
            lineHeight: 16,
            color: HERCOM_COLORS.textMuted,
            textAlign: "center",
          }}
        >
          8 muertes diarias
        </Text>
      </View>
    </View>
  );
}

/** Lista agrupada estilo Figma «Recent destinations». */
function ConsequenceList() {
  return (
    <View
      style={{
        borderRadius: RADIUS.control,
        borderWidth: 1,
        borderColor: HERCOM_COLORS.border,
        backgroundColor: HERCOM_COLORS.white,
        paddingHorizontal: 14,
        paddingVertical: 4,
      }}
    >
      <Text
        style={{
          fontFamily: POPPINS.bold,
          fontSize: 13,
          lineHeight: 18,
          color: HERCOM_COLORS.textMuted,
          paddingTop: 10,
          paddingBottom: 4,
        }}
      >
        Piensa antes de tomar el volante
      </Text>
      {CONSEQUENCE_ROWS.map((row, index) => (
        <View key={row.title}>
          <ConsequenceRow row={row} />
          {index < CONSEQUENCE_ROWS.length - 1 ? <View style={ROW_DIVIDER} /> : null}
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
    >
      {({ pressed }) => (
        <View
          style={{
            minHeight: 52,
            borderRadius: RADIUS.control,
            paddingVertical: 14,
            paddingHorizontal: 20,
            backgroundColor: pressed ? BLUE_ROLES.actionPressed : BLUE_ROLES.action,
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "center",
            gap: 8,
          }}
        >
          <Text
            style={{
              fontFamily: POPPINS.semibold,
              fontSize: 15,
              lineHeight: 20,
              color: BLUE_ROLES.onAction,
            }}
          >
            Infórmame más
          </Text>
          <AppIcon icon={ArrowRight} size={ICON.size.sm} color={BLUE_ROLES.onAction} />
        </View>
      )}
    </Pressable>
  );
}

/** Sección de seguridad (home cliente) — lenguaje visual Figma mobility-ai-passengers. */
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
          padding: 16,
          gap: 14,
          ...ELEVATION.card,
        }}
      >
        <SafetyIntroBlock />
        <ConsequenceList />
        <InformMeButton commercialBaseUrl={commercialBaseUrl} />
      </View>
    </View>
  );
}