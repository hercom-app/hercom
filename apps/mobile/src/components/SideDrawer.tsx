import { useEffect, useRef, useState } from "react";
import { PRIVACY_DOCUMENT, TERMS_DOCUMENT } from "@proyecto/legal";
import {
  Animated,
  Dimensions,
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAuthActions } from "@convex-dev/auth/react";
import { useQuery } from "convex/react";
import { api } from "@proyecto/backend";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAppMode } from "../contexts/AppModeContext";
import { DrawerIcon } from "./DrawerIcons";
import { LegalDocumentModal } from "./LegalDocumentModal";
import { ClientSocialLinks } from "./ClientSocialLinks";
import { UiBadge } from "./ui";
import { useAppTheme } from "../contexts/ThemeContext";
import { HERCOM_COLORS, POPPINS } from "../constants/theme";
import { formatClientDisplayName } from "./client/ClientAccountUi";

const DRAWER_WIDTH = Math.min(Dimensions.get("window").width * 0.88, 360);

const UI = {
  canvas: "#F7F8FA",
  card: "#FFFFFF",
  border: "#E5E7EB",
  divider: "#F0F0F0",
  text: "#111827",
  muted: "#6B7280",
  danger: "#DC2626",
  dangerSoft: "#FEF2F2",
  radius: 18,
} as const;

type SideDrawerProps = {
  visible: boolean;
  onClose: () => void;
  userName: string;
  userEmail?: string | null;
  avatarUrl?: string | null;
  /** Conservado para llamadas de pantallas legadas; el menú actual no muestra avisos. */
  unreadCount?: number;
  activeItem?: string;
  onSelectItem?: (key: string) => void;
};

function DrawerLine({
  icon,
  label,
  onPress,
  last = false,
  badge,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  onPress: () => void;
  last?: boolean;
  badge?: number;
}) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label}>
      <View style={[styles.line, last ? null : styles.lineDivider]}>
        <Ionicons name={icon} size={20} color={UI.text} />
        <Text style={styles.lineLabel}>{label}</Text>
        {badge !== undefined && badge > 0 ? (
          <UiBadge count={badge} />
        ) : (
          <Ionicons name="chevron-forward" size={18} color="#9CA3AF" />
        )}
      </View>
    </Pressable>
  );
}

/** Menú lateral — tarjetas agrupadas (estilo configuración claro). */
export function SideDrawer({
  visible,
  onClose,
  userName,
  userEmail,
  avatarUrl,
  activeItem = "ciudad",
  onSelectItem,
}: SideDrawerProps) {
  const insets = useSafeAreaInsets();
  const { signOut } = useAuthActions();
  const { mode } = useAppMode();
  const { scheme, setScheme } = useAppTheme();
  const slide = useRef(new Animated.Value(-DRAWER_WIDTH)).current;
  const supportUnread = useQuery(api.support.getMyUnreadCount) ?? 0;
  const me = useQuery(api.users.getMe);
  const [legalDoc, setLegalDoc] = useState<"terms" | "privacy" | null>(null);

  const displayName =
    me !== undefined && me !== null
      ? formatClientDisplayName({
          firstName: me.firstName,
          firstLastName: me.firstLastName,
          secondLastName: me.secondLastName,
          fallback: userName || me.name || me.email || undefined,
        })
      : userName.trim() !== ""
        ? userName
        : "Tu nombre";

  const subtitle = userEmail?.trim() ?? me?.email?.trim() ?? "";
  const initial = (displayName.trim()[0] ?? "H").toUpperCase();

  useEffect(() => {
    if (visible) {
      Animated.timing(slide, {
        toValue: 0,
        duration: 240,
        useNativeDriver: true,
      }).start();
    } else {
      slide.setValue(-DRAWER_WIDTH);
    }
  }, [slide, visible]);

  function handleSelect(key: string) {
    onSelectItem?.(key);
    onClose();
  }

  function openLegal(doc: "terms" | "privacy") {
    setLegalDoc(doc);
    onClose();
  }

  return (
    <>
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.overlayRow}>
        <Animated.View
          style={[
            styles.panel,
            {
              width: DRAWER_WIDTH,
              transform: [{ translateX: slide }],
              paddingTop: insets.top + 8,
              paddingBottom: insets.bottom + 12,
            },
          ]}
        >
          <View style={styles.panelHeader}>
            <Text style={styles.panelTitle}>Menú</Text>
            <Pressable
              onPress={onClose}
              accessibilityLabel="Cerrar menú"
              hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
              style={styles.closeBtn}
            >
              <DrawerIcon name="close" />
            </Pressable>
          </View>

          <ScrollView
            style={styles.flex}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
          >
            <Pressable
              style={styles.card}
              onPress={() => handleSelect("configuracion")}
              accessibilityRole="button"
              accessibilityLabel="Mi información"
            >
              <View style={styles.profileRow}>
                {avatarUrl !== undefined && avatarUrl !== null && avatarUrl !== "" ? (
                  <Image source={{ uri: avatarUrl }} style={styles.menuAvatar} />
                ) : (
                  <View style={[styles.menuAvatar, styles.avatarFallback]}>
                    <Text style={styles.avatarInitial}>{initial}</Text>
                  </View>
                )}
                <View style={styles.profileText}>
                  <Text style={styles.profileName} numberOfLines={1}>
                    {displayName}
                  </Text>
                  {subtitle !== "" ? (
                    <Text style={styles.profileHandle} numberOfLines={1}>
                      {subtitle}
                    </Text>
                  ) : null}
                </View>
                <Ionicons name="chevron-forward" size={18} color="#9CA3AF" />
              </View>
            </Pressable>

            <View style={styles.card}>
              <DrawerLine
                icon="map-outline"
                label="Pedir un servicio"
                onPress={() => handleSelect("ciudad")}
              />
              <DrawerLine
                icon="time-outline"
                label="Mis servicios"
                onPress={() => handleSelect("historial")}
                last
              />
            </View>

            <View style={styles.card}>
              <DrawerLine
                icon="chatbubble-ellipses-outline"
                label="Soporte"
                onPress={() => handleSelect("ayuda")}
                badge={supportUnread > 0 ? supportUnread : undefined}
              />
              <DrawerLine
                icon="shield-checkmark-outline"
                label="Seguridad"
                onPress={() => handleSelect("seguridad")}
              />
              <View style={styles.line}>
                <Ionicons name="moon-outline" size={20} color={UI.text} />
                <Text style={styles.lineLabel}>Modo oscuro</Text>
                <Switch
                  value={scheme === "dark"}
                  onValueChange={(enabled) =>
                    void setScheme(enabled ? "dark" : "light")
                  }
                  trackColor={{
                    false: "#D1D5DB",
                    true: HERCOM_COLORS.primary,
                  }}
                  thumbColor={HERCOM_COLORS.white}
                  ios_backgroundColor="#D1D5DB"
                />
              </View>
            </View>

            <View style={styles.card}>
              <DrawerLine
                icon="document-text-outline"
                label="Términos de uso"
                onPress={() => openLegal("terms")}
              />
              <DrawerLine
                icon="shield-outline"
                label="Políticas de privacidad"
                onPress={() => openLegal("privacy")}
                last
              />
            </View>

          </ScrollView>

          <View style={styles.footer}>
            <Pressable
              style={styles.logoutButton}
              onPress={() => {
                onClose();
                void signOut();
              }}
              accessibilityRole="button"
              accessibilityLabel="Cerrar sesión"
            >
              <Ionicons name="log-out-outline" size={18} color={UI.danger} />
              <Text style={styles.logoutText}>Cerrar sesión</Text>
            </Pressable>
            {mode !== "driver" ? <ClientSocialLinks /> : null}
          </View>
        </Animated.View>

        <Pressable
          style={styles.scrim}
          onPress={onClose}
          accessibilityLabel="Cerrar menú"
        />
      </View>
    </Modal>
    {legalDoc === "terms" ? (
      <LegalDocumentModal
        visible
        document={TERMS_DOCUMENT}
        title={TERMS_DOCUMENT.title}
        onClose={() => setLegalDoc(null)}
      />
    ) : null}
    {legalDoc === "privacy" ? (
      <LegalDocumentModal
        visible
        document={PRIVACY_DOCUMENT}
        title={PRIVACY_DOCUMENT.title}
        onClose={() => setLegalDoc(null)}
      />
    ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  overlayRow: {
    flex: 1,
    flexDirection: "row",
  },
  panel: {
    height: "100%",
    backgroundColor: UI.canvas,
    borderRightWidth: 1,
    borderRightColor: UI.border,
  },
  flex: {
    flex: 1,
  },
  panelHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingBottom: 8,
  },
  panelTitle: {
    fontFamily: POPPINS.semibold,
    fontSize: 20,
    color: UI.text,
  },
  closeBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: UI.card,
    borderWidth: 1,
    borderColor: UI.border,
  },
  scrollContent: {
    paddingHorizontal: 14,
    gap: 12,
    paddingBottom: 16,
  },
  card: {
    backgroundColor: UI.card,
    borderRadius: UI.radius,
    borderWidth: 1,
    borderColor: UI.border,
    overflow: "hidden",
  },
  profileRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 14,
  },
  menuAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "#E5E7EB",
  },
  avatarFallback: {
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: HERCOM_COLORS.primarySoft,
  },
  avatarInitial: {
    fontFamily: POPPINS.bold,
    fontSize: 18,
    color: HERCOM_COLORS.primary,
  },
  profileText: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  profileName: {
    fontFamily: POPPINS.semibold,
    fontSize: 16,
    color: UI.text,
  },
  profileHandle: {
    fontFamily: POPPINS.regular,
    fontSize: 13,
    color: UI.muted,
  },
  line: {
    minHeight: 54,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 16,
  },
  lineDivider: {
    borderBottomWidth: 1,
    borderBottomColor: UI.divider,
  },
  lineLabel: {
    flex: 1,
    fontFamily: POPPINS.medium,
    fontSize: 15,
    color: UI.text,
  },
  footer: {
    paddingHorizontal: 14,
    paddingTop: 8,
    gap: 12,
    borderTopWidth: 1,
    borderTopColor: UI.divider,
  },
  logoutButton: {
    minHeight: 52,
    borderRadius: 16,
    backgroundColor: UI.dangerSoft,
    borderWidth: 1,
    borderColor: "#FECACA",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  logoutText: {
    fontFamily: POPPINS.semibold,
    fontSize: 15,
    color: UI.danger,
  },
  scrim: {
    flex: 1,
    backgroundColor: "rgba(17, 22, 34, 0.72)",
  },
});