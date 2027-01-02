import { Text, TouchableOpacity, View } from "react-native";
import {
  BLUE_ROLES,
  ELEVATION,
  HERCOM_COLORS,
  ICON,
  MOBILITY,
  POPPINS,
  RADIUS,
} from "../../constants/theme";
import {
  ArrowRightGlyph,
  ChevronRightGlyph,
  DotsGlyph,
  HomeGlyph,
  WorkGlyph,
} from "./RouteIcons";

export const HOME_DESTINATION_PROMPT = "¿Dónde te llevamos?";

export type HomeShortcut = {
  key: string;
  label: string;
  icon: "home" | "work" | "more";
  saved: boolean;
  onPress: () => void;
  onLongPress?: () => void;
};

type HomeTripCardProps = {
  originTitle: string;
  originSubtitle?: string;
  onOriginPress: () => void;
  onDestinationPress: () => void;
  shortcuts: HomeShortcut[];
  shortcutsReady: boolean;
};

const SHORTCUT_HEIGHT = 44;
const RAIL_WIDTH = 24;

function ShortcutButton({
  shortcut,
  flex,
}: {
  shortcut: HomeShortcut;
  flex?: boolean;
}) {
  return (
    <TouchableOpacity
      activeOpacity={0.75}
      onPress={shortcut.onPress}
      onLongPress={shortcut.onLongPress}
      accessibilityRole="button"
      accessibilityLabel={shortcut.label}
      accessibilityHint={
        shortcut.icon === "more"
          ? "Ver todos tus lugares y destinos recientes"
          : shortcut.saved
            ? "Usar como destino. Mantén presionado para cambiarlo"
            : "Guardar esta dirección"
      }
      style={flex ? { flex: 1, minWidth: 0 } : { flexShrink: 0 }}
    >
      <View
        style={{
          height: SHORTCUT_HEIGHT,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
          gap: 8,
          paddingLeft: 6,
          paddingRight: 16,
          borderRadius: MOBILITY.radius.pill,
          borderWidth: 1,
          borderColor: HERCOM_COLORS.border,
          backgroundColor: HERCOM_COLORS.white,
        }}
      >
        <View
          style={{
            width: 32,
            height: 32,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          {shortcut.icon === "home" ? (
            <HomeGlyph size={ICON.size.sm} color={HERCOM_COLORS.text} />
          ) : shortcut.icon === "work" ? (
            <WorkGlyph size={ICON.size.sm} color={HERCOM_COLORS.text} />
          ) : (
            <DotsGlyph size={ICON.size.md} color={HERCOM_COLORS.text} />
          )}
        </View>
        <Text
          numberOfLines={1}
          style={{
            fontFamily: POPPINS.semibold,
            fontSize: 13.5,
            color: HERCOM_COLORS.text,
          }}
        >
          {shortcut.label}
        </Text>
      </View>
    </TouchableOpacity>
  );
}

function OriginDot() {
  return (
    <View
      style={{
        width: 22,
        height: 22,
        borderRadius: 11,
        backgroundColor: BLUE_ROLES.action,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <View
        style={{
          width: 8,
          height: 8,
          borderRadius: 4,
          backgroundColor: HERCOM_COLORS.white,
        }}
      />
    </View>
  );
}

function DestinationDot() {
  return (
    <View
      style={{
        width: 10,
        height: 10,
        borderRadius: 5,
        backgroundColor: HERCOM_COLORS.iconMuted,
      }}
    />
  );
}

export function HomeTripCard({
  originTitle,
  onOriginPress,
  onDestinationPress,
  shortcuts,
  shortcutsReady,
}: HomeTripCardProps) {
  const tripShortcuts = shortcuts.filter((item) => item.icon !== "more");
  const moreShortcut = shortcuts.find((item) => item.icon === "more");

  return (
    <View
      style={{
        borderRadius: RADIUS.card,
        backgroundColor: HERCOM_COLORS.white,
        borderWidth: 1,
        borderColor: HERCOM_COLORS.border,
        padding: 14,
        ...ELEVATION.card,
      }}
    >
      <View style={{ flexDirection: "row" }}>
        <View
          style={{
            width: RAIL_WIDTH,
            marginRight: 10,
            alignItems: "center",
            paddingTop: 8,
          }}
        >
          <OriginDot />
          <View
            style={{
              flex: 1,
              width: 2,
              marginTop: 4,
              backgroundColor: HERCOM_COLORS.borderStrong,
            }}
          />
        </View>

        <TouchableOpacity
          activeOpacity={0.7}
          onPress={onOriginPress}
          accessibilityRole="button"
          accessibilityLabel={`Punto de recojo: ${originTitle}`}
          accessibilityHint="Cambiar el punto de recojo"
          style={{ flex: 1, minWidth: 0, paddingBottom: 12 }}
        >
          <Text
            style={{
              fontFamily: POPPINS.regular,
              fontSize: 12,
              lineHeight: 16,
              color: HERCOM_COLORS.textMuted,
            }}
          >
            Punto de recojo
          </Text>
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 4,
              marginTop: 2,
            }}
          >
            <Text
              numberOfLines={1}
              style={{
                flexShrink: 1,
                fontFamily: POPPINS.semibold,
                fontSize: 15,
                lineHeight: 20,
                color: HERCOM_COLORS.text,
              }}
            >
              {originTitle}
            </Text>
            <ChevronRightGlyph size={16} color={HERCOM_COLORS.textMuted} />
          </View>
        </TouchableOpacity>
      </View>

      <View style={{ flexDirection: "row", alignItems: "center" }}>
        <View
          style={{
            width: RAIL_WIDTH,
            marginRight: 10,
            alignSelf: "stretch",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <View
            style={{
              position: "absolute",
              top: 0,
              bottom: "50%",
              width: 2,
              backgroundColor: HERCOM_COLORS.borderStrong,
            }}
          />
          <DestinationDot />
        </View>

        <TouchableOpacity
          activeOpacity={0.85}
          onPress={onDestinationPress}
          accessibilityRole="button"
          accessibilityLabel={HOME_DESTINATION_PROMPT}
          style={{ flex: 1, minWidth: 0 }}
        >
          <View
            style={{
              minHeight: 54,
              flexDirection: "row",
              alignItems: "center",
              gap: 10,
              paddingLeft: 14,
              paddingRight: 7,
              paddingVertical: 7,
              borderRadius: 14,
              backgroundColor: HERCOM_COLORS.surfaceMuted,
            }}
          >
            <Text
              numberOfLines={2}
              style={{
                flex: 1,
                fontFamily: POPPINS.medium,
                fontSize: 16,
                lineHeight: 19,
                color: HERCOM_COLORS.textMuted,
              }}
            >
              {HOME_DESTINATION_PROMPT}
            </Text>
            <View
              style={{
                width: 40,
                height: 40,
                borderRadius: 20,
                backgroundColor: BLUE_ROLES.action,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <ArrowRightGlyph size={ICON.size.md} color={BLUE_ROLES.onAction} />
            </View>
          </View>
        </TouchableOpacity>
      </View>

      {shortcutsReady && (
        <View style={{ flexDirection: "row", gap: 8, marginTop: 12 }}>
          {tripShortcuts.map((shortcut) => (
            <ShortcutButton key={shortcut.key} shortcut={shortcut} flex />
          ))}
          {moreShortcut !== undefined && (
            <ShortcutButton shortcut={moreShortcut} />
          )}
        </View>
      )}
    </View>
  );
}