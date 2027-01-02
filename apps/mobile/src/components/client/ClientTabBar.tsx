import { Text, TouchableOpacity, View } from "react-native";
import { Calendar, House, MessageCircle, UserRound } from "lucide-react-native";
import { AppIcon } from "../icons/AppIcon";
import { HERCOM_COLORS, POPPINS } from "../../constants/theme";

export type ClientTab = "pedir" | "servicios" | "ayuda" | "perfil";

/** Orden Figma dashboard: Inicio · Reservas · Ayuda · Perfil */
const TABS: {
  key: ClientTab;
  label: string;
  icon: typeof House;
}[] = [
  { key: "pedir", label: "Inicio", icon: House },
  { key: "servicios", label: "Reservas", icon: Calendar },
  { key: "ayuda", label: "Ayuda", icon: MessageCircle },
  { key: "perfil", label: "Perfil", icon: UserRound },
];

const TAB_INACTIVE = "#4B5874";
const TAB_ACTIVE_ICON_BG = "#EFF6FF";
/** Chrome Figma ClientTabBar: 60 px = 3 + 54 + 3 (sin safe area). */
const TAB_BAR_CHROME_HEIGHT = 60;
const TAB_MARGIN_Y = 3;
const TAB_CELL_HEIGHT = 54;
const TAB_ICON_TOP = 2.5;
const TAB_LABEL_GAP = 4;
const TAB_ICON_SIZE = 30;
const TAB_ACTIVE_CAPSULE = { width: 52, height: 34, borderRadius: 16 };

/** Solo inset del sistema; no sumar nav bar extra (ya viene en bottomInset). */
function tabBarSafePadding(bottomInset: number): number {
  return Math.max(bottomInset, 8);
}

/** Altura total que ocupa la barra desde el borde inferior de la pantalla. */
export function clientTabBarOccupiedHeight(bottomInset: number): number {
  return TAB_BAR_CHROME_HEIGHT + tabBarSafePadding(bottomInset);
}

/** Espacio para que el contenido no quede bajo la barra. */
export function clientTabBarClearance(bottomInset: number): number {
  return clientTabBarOccupiedHeight(bottomInset);
}

/** @deprecated Usar clientTabBarOccupiedHeight; conservado por imports antiguos. */
export function clientTabBarBottomOffset(bottomInset: number): number {
  return tabBarSafePadding(bottomInset);
}

type ClientTabBarProps = {
  active: ClientTab;
  onChange: (tab: ClientTab) => void;
  badges?: Partial<Record<ClientTab, number>>;
  bottomInset: number;
};

/** Barra inferior cliente — ancho completo, borde superior (Figma ClientTabBar). */
export function ClientTabBar({
  active,
  onChange,
  badges = {},
  bottomInset,
}: ClientTabBarProps) {
  const safePad = tabBarSafePadding(bottomInset);

  return (
    <View
      pointerEvents="box-none"
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        bottom: 0,
        zIndex: 20,
        backgroundColor: HERCOM_COLORS.white,
        borderTopWidth: 1,
        borderTopColor: HERCOM_COLORS.border,
        paddingBottom: safePad,
      }}
    >
      <View
        style={{
          height: TAB_BAR_CHROME_HEIGHT,
          paddingTop: TAB_MARGIN_Y,
          paddingBottom: TAB_MARGIN_Y,
        }}
      >
        <View style={{ flexDirection: "row", height: TAB_CELL_HEIGHT }}>
          {TABS.map((tab) => {
            const selected = tab.key === active;
            const badge = badges[tab.key] ?? 0;
            const iconColor = selected ? HERCOM_COLORS.primary : TAB_INACTIVE;
            const labelColor = selected ? HERCOM_COLORS.text : TAB_INACTIVE;
            return (
              <TouchableOpacity
                key={tab.key}
                onPress={() => onChange(tab.key)}
                activeOpacity={0.75}
                accessibilityRole="tab"
                accessibilityState={{ selected }}
                accessibilityLabel={
                  badge > 0 ? `${tab.label}, ${badge} nuevos` : tab.label
                }
                style={{
                  flex: 1,
                  height: TAB_CELL_HEIGHT,
                  alignItems: "center",
                  paddingTop: TAB_ICON_TOP,
                }}
              >
                <View
                  style={{
                    width: TAB_ACTIVE_CAPSULE.width,
                    height: TAB_ACTIVE_CAPSULE.height,
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  {selected && (
                    <View
                      style={{
                        position: "absolute",
                        width: TAB_ACTIVE_CAPSULE.width,
                        height: TAB_ACTIVE_CAPSULE.height,
                        borderRadius: TAB_ACTIVE_CAPSULE.borderRadius,
                        backgroundColor: TAB_ACTIVE_ICON_BG,
                        top: 0.5,
                      }}
                    />
                  )}
                  <View>
                    <AppIcon icon={tab.icon} size={TAB_ICON_SIZE} color={iconColor} />
                    {badge > 0 && (
                      <View
                        style={{
                          position: "absolute",
                          top: -4,
                          right: -10,
                          minWidth: 18,
                          height: 18,
                          paddingHorizontal: 4,
                          borderRadius: 9,
                          backgroundColor: HERCOM_COLORS.danger,
                          alignItems: "center",
                          justifyContent: "center",
                        }}
                      >
                        <Text
                          style={{
                            fontFamily: POPPINS.bold,
                            fontSize: 11,
                            color: HERCOM_COLORS.white,
                          }}
                        >
                          {badge > 9 ? "9+" : badge}
                        </Text>
                      </View>
                    )}
                  </View>
                </View>
                <Text
                  numberOfLines={1}
                  style={{
                    marginTop: TAB_LABEL_GAP,
                    fontFamily: selected ? POPPINS.extrabold : POPPINS.medium,
                    fontSize: selected ? 12.5 : 11.5,
                    lineHeight: 15,
                    color: labelColor,
                  }}
                >
                  {tab.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>
    </View>
  );
}