import { Pressable, ScrollView, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useQuery } from "convex/react";
import { api } from "@proyecto/backend";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AccountScreenShell } from "../components/AccountScreenShell";
import { UiBadge } from "../components/ui";
import { HERCOM_COLORS, MOBILITY, POPPINS } from "../constants/theme";

type ClientHelpHubScreenProps = {
  onOpenFaq: () => void;
  onOpenSupport: () => void;
  onOpenSecurity: () => void;
};

function HelpRow({
  icon,
  label,
  hint,
  onPress,
  last = false,
  badge,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  hint: string;
  onPress: () => void;
  last?: boolean;
  badge?: number;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      <View
        style={{
          minHeight: 68,
          flexDirection: "row",
          alignItems: "center",
          gap: 12,
          paddingHorizontal: 16,
          borderBottomWidth: last ? 0 : 1,
          borderBottomColor: MOBILITY.border,
        }}
      >
        <View
          style={{
            width: 40,
            height: 40,
            borderRadius: MOBILITY.radius.well,
            backgroundColor: MOBILITY.well,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Ionicons name={icon} size={20} color={HERCOM_COLORS.primary} />
        </View>
        <View style={{ flex: 1 }}>
          <Text
            style={{
              fontFamily: POPPINS.semibold,
              fontSize: 15,
              color: HERCOM_COLORS.text,
            }}
          >
            {label}
          </Text>
          <Text
            style={{
              marginTop: 2,
              fontFamily: POPPINS.regular,
              fontSize: 13,
              color: HERCOM_COLORS.textMuted,
            }}
          >
            {hint}
          </Text>
        </View>
        {badge !== undefined && badge > 0 ? (
          <UiBadge count={badge} />
        ) : (
          <Ionicons
            name="chevron-forward"
            size={18}
            color={HERCOM_COLORS.iconMuted}
          />
        )}
      </View>
    </Pressable>
  );
}

/** Ayuda del cliente: preguntas, soporte y seguridad. */
export function ClientHelpHubScreen({
  onOpenFaq,
  onOpenSupport,
  onOpenSecurity,
}: ClientHelpHubScreenProps) {
  const insets = useSafeAreaInsets();
  const supportUnread = useQuery(api.support.getMyUnreadCount) ?? 0;

  return (
    <AccountScreenShell title="Ayuda" variant="passenger">
      <ScrollView
        className="flex-1"
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingTop: 8,
          paddingBottom: insets.bottom + 24,
        }}
        showsVerticalScrollIndicator={false}
      >
        <View
          style={{
            backgroundColor: MOBILITY.surface,
            borderRadius: MOBILITY.radius.card,
            borderWidth: 1,
            borderColor: MOBILITY.border,
            overflow: "hidden",
          }}
        >
          <HelpRow
            icon="help-circle-outline"
            label="Preguntas frecuentes"
            hint="Cómo funciona el chofer para remplazo"
            onPress={onOpenFaq}
          />
          <HelpRow
            icon="chatbubble-ellipses-outline"
            label="Soporte"
            hint="Escríbenos si necesitas ayuda"
            onPress={onOpenSupport}
            badge={supportUnread > 0 ? supportUnread : undefined}
          />
          <HelpRow
            icon="shield-checkmark-outline"
            label="Seguridad"
            hint="Emergencias y centro de seguridad"
            onPress={onOpenSecurity}
            last
          />
        </View>
      </ScrollView>
    </AccountScreenShell>
  );
}
