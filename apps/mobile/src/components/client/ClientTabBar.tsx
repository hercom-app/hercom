import { Text, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { DrawerIcon, type DrawerIconName } from "../DrawerIcons";
import { HERCOM_COLORS, MOBILITY, POPPINS } from "../../constants/theme";

export type ClientTab = "pedir" | "servicios" | "ayuda" | "perfil";

const TABS: { key: ClientTab; label: string; icon: DrawerIconName }[] = [
  { key: "pedir", label: "Pedir", icon: "mapPin" },
  { key: "servicios", label: "Servicios", icon: "clock" },
  { key: "ayuda", label: "Ayuda", icon: "chat" },
  { key: "perfil", label: "Perfil", icon: "user" },
];

type ClientTabBarProps = {
  active: ClientTab;
  onChange: (tab: ClientTab) => void;
  badges?: Partial<Record<ClientTab, number>>;
};

/** Menú inferior fijo del cliente. */
export function ClientTabBar({
  active,
  onChange,
  badges = {},
}: ClientTabBarProps) {
  const insets = useSafeAreaInsets();

  return (
    <View
      style={{
        flexDirection: "row",
        backgroundColor: MOBILITY.navBar,
        paddingTop: 8,
        paddingBottom: Math.max(insets.bottom, 10),
      }}
    >
      {TABS.map((tab) => {
        const selected = tab.key === active;
        const badge = badges[tab.key] ?? 0;
        const tint = selected ? HERCOM_COLORS.white : "#8E8E93";
        return (
          <TouchableOpacity
            key={tab.key}
            onPress={() => onChange(tab.key)}
            activeOpacity={0.7}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            accessibilityLabel={
              badge > 0 ? `${tab.label}, ${badge} nuevos` : tab.label
            }
            style={{ flex: 1, alignItems: "center", paddingVertical: 4 }}
          >
            <View>
              <DrawerIcon
                name={tab.icon}
                color={selected ? HERCOM_COLORS.primary : "#8E8E93"}
                size={24}
              />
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
                marginTop: 3,
                fontFamily: selected ? POPPINS.semibold : POPPINS.medium,
                fontSize: 12,
                color: tint,
              }}
            >
              {tab.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}
