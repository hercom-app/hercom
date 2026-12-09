import { Text, TouchableOpacity, View } from "react-native";
import {
  BLUE_ROLES,
  ELEVATION,
  HERCOM_COLORS,
  ICON,
  POPPINS,
  RADIUS,
} from "../../constants/theme";
import {
  ArrowRightGlyph,
  ChevronRightGlyph,
  DotsGlyph,
  HomeGlyph,
  SearchGlyph,
  StarGlyph,
} from "./RouteIcons";

export const HOME_DESTINATION_PROMPT = "¿Dónde te llevará tu chofer para reemplazo?";

export type HomeShortcut = {
  key: string;
  label: string;
  icon: "home" | "star";
  /** El lugar ya está guardado: el toque lo usa como destino. */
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
  onMorePress: () => void;
};

const SHORTCUT_HEIGHT = 44;
const RAIL_WIDTH = 24;

const SHORTCUT_BOX = {
  height: SHORTCUT_HEIGHT,
  flexDirection: "row" as const,
  alignItems: "center" as const,
  justifyContent: "center" as const,
  gap: 5,
  paddingHorizontal: 8,
  borderRadius: RADIUS.tile,
  borderWidth: 1,
  borderColor: HERCOM_COLORS.borderStrong,
  backgroundColor: HERCOM_COLORS.white,
};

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

function ShortcutButton({ shortcut }: { shortcut: HomeShortcut }) {
  return (
    <TouchableOpacity
      activeOpacity={0.75}
      onPress={shortcut.onPress}
      onLongPress={shortcut.onLongPress}
      accessibilityRole="button"
      accessibilityLabel={shortcut.label}
      accessibilityHint={
        shortcut.saved
          ? "Usar como destino. Mantén presionado para cambiarlo"
          : "Guardar esta dirección"
      }
      style={{ flex: 1, minWidth: 0 }}
    >
      <View style={SHORTCUT_BOX}>
        {shortcut.icon === "home" ? (
          <HomeGlyph size={ICON.size.sm} color={BLUE_ROLES.action} />
        ) : (
          <StarGlyph size={ICON.size.sm} color={BLUE_ROLES.action} filled={shortcut.saved} />
        )}
        <Text
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.82}
          style={{
            flexShrink: 1,
            fontFamily: POPPINS.semibold,
            fontSize: 13,
            color: HERCOM_COLORS.text,
          }}
        >
          {shortcut.label}
        </Text>
      </View>
    </TouchableOpacity>
  );
}

export function HomeTripCard({
  originTitle,
  onOriginPress,
  onDestinationPress,
  shortcuts,
  shortcutsReady,
  onMorePress,
}: HomeTripCardProps) {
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
      {/* Fila de origen con bolita azul a la izquierda y conector vertical */}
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

      {/* Fila de destino con bolita gris a la izquierda y cuadro gris con lupa + botón azul */}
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
              borderRadius: RADIUS.control,
              backgroundColor: HERCOM_COLORS.surfaceMuted,
            }}
          >
            <SearchGlyph size={ICON.size.md} color={HERCOM_COLORS.textMuted} />
            <Text
              numberOfLines={2}
              style={{
                flex: 1,
                fontFamily: POPPINS.medium,
                fontSize: 14,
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
          {shortcuts.map((shortcut) => (
            <ShortcutButton key={shortcut.key} shortcut={shortcut} />
          ))}
          <TouchableOpacity
            activeOpacity={0.75}
            onPress={onMorePress}
            accessibilityRole="button"
            accessibilityLabel="Más"
            accessibilityHint="Ver todos tus lugares y destinos recientes"
            style={{ width: 48 }}
          >
            <View style={SHORTCUT_BOX}>
              <DotsGlyph size={ICON.size.md} color={HERCOM_COLORS.text} />
            </View>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}
