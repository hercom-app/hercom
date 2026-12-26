import { ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AccountScreenShell } from "../components/AccountScreenShell";
import { SecurityCenterActions } from "../components/HelpFab";

type ClientSecurityScreenProps = {
  onOpenMenu?: () => void;
  onBack?: () => void;
  fallbackCenter?: { lat: number; lng: number };
};

/** Mismas acciones que el botón del escudo. */
export function ClientSecurityScreen({
  onOpenMenu,
  onBack,
  fallbackCenter,
}: ClientSecurityScreenProps) {
  const insets = useSafeAreaInsets();
  return (
    <AccountScreenShell title="Seguridad" onOpenMenu={onOpenMenu} onBack={onBack}>
      <ScrollView
        className="flex-1"
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingTop: 20,
          paddingBottom: insets.bottom + 24,
        }}
        showsVerticalScrollIndicator={false}
      >
        <SecurityCenterActions fallbackCenter={fallbackCenter} />
        <View style={{ height: 8 }} />
      </ScrollView>
    </AccountScreenShell>
  );
}
