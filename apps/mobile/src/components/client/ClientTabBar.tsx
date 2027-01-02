import { Platform, Text, TouchableOpacity, View } from "react-native";
import { Calendar, Compass, House, UserRound } from "lucide-react-native";
import { AppIcon } from "../icons/AppIcon";
import { ELEVATION, HERCOM_COLORS, POPPINS } from "../../constants/theme";

export type ClientTab = "pedir" | "servicios" | "ayuda" | "perfil";

const TABS: {
  key: ClientTab;
  label: string;
  icon: typeof House;
}[] = [
  { key: "pedir", label: "Inicio", icon: House },
  { key: "ayuda", label: "Explorar", icon: Compass },
  { key: "servicios", label: "Reservas", icon: Calendar },
  { key: "perfil", label: "Perfil", icon: UserRound },
];

const TAB_INACTIVE = "#4A4A4A";
const TAB_ACTIVE_CAPULE = "#EFF6FF";

type ClientTabBarProps = {
  active: ClientTab;
  onChange: (tab: ClientTab) => void;
  badges?: Partial<Record<ClientTab, number>>;
  /** Distancia desde el borde inferior de la pantalla (safe area). */
  bottomInset: number;
};

/** Espacio sobre la barra de navegación del sistema (gestos / 3 botones en Android). */
export function clientTabBarBottomOffset(bottomInset: number): number {
  const systemNav = Platform.OS === "android" ? 28 : 16;
  return Math.max(bottomInset, 12) + systemNav;
}

/** Menú inferior del cliente — pastilla flotante estilo Figma dashboard-cliente. */
export function ClientTabBar({
  active,
  onChange,
  badges = {},
  bottomInset,
}: ClientTabBarProps) {
  return (
    <View
      pointerEvents="box-none"
      style={{
        position: "absolute",
        left: 16,
        right: 16,
        bottom: clientTabBarBottomOffset(bottomInset),
        zIndex: 20,
      }}
    >
      <View
        style={{
          height: 68,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          paddingHorizontal: 14,
          borderRadius: 24,
          borderWidth: 1,
          borderColor: HERCOM_COLORS.border,
          backgroundColor: HERCOM_COLORS.white,
          ...ELEVATION.card,
        }}
      >
        {TABS.map((tab) => {
          const selected = tab.key === active;
          const badge = badges[tab.key] ?? 0;
          const tint = selected ? HERCOM_COLORS.primary : TAB_INACTIVE;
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
                height: 54,
                alignItems: "center",
                justifyContent: "center",
                gap: 2,
              }}
            >
              {selected && (
                <View
                  style={{
                    position: "absolute",
                    width: 68,
                    height: 50,
                    borderRadius: 19,
                    backgroundColor: TAB_ACTIVE_CAPULE,
                    top: 2,
                  }}
                />
              )}
              <View>
                <AppIcon icon={tab.icon} size={24} color={tint} />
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
              <Text
                numberOfLines={1}
                style={{
                  fontFamily: POPPINS.semibold,
                  fontSize: 11.5,
                  lineHeight: 15,
                  color: tint,
                }}
              >
                {tab.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

/** Espacio para que el contenido no quede bajo la pastilla. */
export function clientTabBarClearance(bottomInset: number): number {
  return 68 + 16 + clientTabBarBottomOffset(bottomInset);
}