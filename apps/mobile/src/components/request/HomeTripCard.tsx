import { Platform, Pressable, Text, View } from "react-native";
import { HERCOM_COLORS, POPPINS } from "../../constants/theme";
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

const SHORTCUT_HEIGHT = 46;

/** El borde va en un `View`: en Android un `Pressable` no pinta `borderWidth`. */
const SHORTCUT_BOX = {
  height: SHORTCUT_HEIGHT,
  flexDirection: "row" as const,
  alignItems: "center" as const,
  justifyContent: "center" as const,
  gap: 6,
  paddingHorizontal: 8,
  borderRadius: 14,
  borderWidth: 1,
  borderColor: "#D0D6DE",
  backgroundColor: HERCOM_COLORS.white,
};

function OriginDot() {
  return (
    <View
      style={{
        width: 22,
        height: 22,
        borderRadius: 11,
        backgroundColor: "rgba(11, 112, 254, 0.16)",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <View
        style={{
          width: 12,
          height: 12,
          borderRadius: 6,
          backgroundColor: HERCOM_COLORS.primary,
          borderWidth: 2,
          borderColor: HERCOM_COLORS.white,
        }}
      />
    </View>
  );
}

function ShortcutButton({ shortcut }: { shortcut: HomeShortcut }) {
  const iconColor = HERCOM_COLORS.primary;
  return (
    <Pressable
      onPress={shortcut.onPress}
      onLongPress={shortcut.onLongPress}
      accessibilityRole="button"
      accessibilityLabel={shortcut.label}
      accessibilityHint={
        shortcut.saved
          ? "Usar como destino. Mantén presionado para cambiarlo"
          : "Guardar esta dirección"
      }
      style={({ pressed }) => ({ flex: 1, minWidth: 0, opacity: pressed ? 0.7 : 1 })}
    >
      <View style={SHORTCUT_BOX}>
        {shortcut.icon === "home" ? (
          <HomeGlyph size={17} color={iconColor} />
        ) : (
          <StarGlyph size={17} color={iconColor} filled={shortcut.saved} />
        )}
        <Text
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.85}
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
    </Pressable>
  );
}

export function HomeTripCard({
  originTitle,
  originSubtitle,
  onOriginPress,
  onDestinationPress,
  shortcuts,
  shortcutsReady,
  onMorePress,
}: HomeTripCardProps) {
  return (
    <View
      style={{
        borderRadius: 20,
        backgroundColor: HERCOM_COLORS.white,
        borderWidth: 1,
        borderColor: HERCOM_COLORS.border,
        padding: 14,
        ...CARD_SHADOW,
      }}
    >
      <Pressable
        onPress={onOriginPress}
        accessibilityRole="button"
        accessibilityLabel={`Punto de recojo: ${originSubtitle ?? originTitle}`}
        accessibilityHint="Cambiar el punto de recojo"
        style={({ pressed }) => ({
          flexDirection: "row",
          alignItems: "center",
          gap: 12,
          paddingVertical: 4,
          opacity: pressed ? 0.7 : 1,
        })}
      >
        <OriginDot />
        <View style={{ flex: 1, minWidth: 0 }}>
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
          <Text
            numberOfLines={1}
            style={{
              fontFamily: POPPINS.semibold,
              fontSize: 15,
              lineHeight: 20,
              color: HERCOM_COLORS.text,
            }}
          >
            {originTitle}
          </Text>
          {originSubtitle !== undefined && (
            <Text
              numberOfLines={1}
              style={{
                fontFamily: POPPINS.regular,
                fontSize: 13,
                lineHeight: 18,
                color: HERCOM_COLORS.textMuted,
              }}
            >
              {originSubtitle}
            </Text>
          )}
        </View>
        <ChevronRightGlyph size={18} color={HERCOM_COLORS.textMuted} />
      </Pressable>

      <View
        style={{
          marginLeft: 10,
          width: 2,
          height: 12,
          borderRadius: 1,
          backgroundColor: HERCOM_COLORS.border,
        }}
      />

      <Pressable
        onPress={onDestinationPress}
        accessibilityRole="button"
        accessibilityLabel={HOME_DESTINATION_PROMPT}
        style={({ pressed }) => ({
          marginTop: 4,
          minHeight: 56,
          flexDirection: "row",
          alignItems: "center",
          gap: 10,
          paddingLeft: 14,
          paddingRight: 8,
          paddingVertical: 8,
          borderRadius: 16,
          backgroundColor: HERCOM_COLORS.surfaceMuted,
          opacity: pressed ? 0.85 : 1,
        })}
      >
        <SearchGlyph size={20} color={HERCOM_COLORS.textSecondary} />
        <Text
          numberOfLines={2}
          style={{
            flex: 1,
            fontFamily: POPPINS.medium,
            fontSize: 15,
            lineHeight: 20,
            color: HERCOM_COLORS.textSecondary,
          }}
        >
          {HOME_DESTINATION_PROMPT}
        </Text>
        <View
          style={{
            width: 40,
            height: 40,
            borderRadius: 20,
            backgroundColor: HERCOM_COLORS.primary,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <ArrowRightGlyph size={20} color={HERCOM_COLORS.white} />
        </View>
      </Pressable>

      {shortcutsReady && (
        <View style={{ flexDirection: "row", gap: 8, marginTop: 12 }}>
          {shortcuts.map((shortcut) => (
            <ShortcutButton key={shortcut.key} shortcut={shortcut} />
          ))}
          <Pressable
            onPress={onMorePress}
            accessibilityRole="button"
            accessibilityLabel="Más"
            accessibilityHint="Ver todos tus lugares y destinos recientes"
            style={({ pressed }) => ({ width: 50, opacity: pressed ? 0.7 : 1 })}
          >
            <View style={SHORTCUT_BOX}>
              <DotsGlyph size={20} color={HERCOM_COLORS.text} />
            </View>
          </Pressable>
        </View>
      )}
    </View>
  );
}
