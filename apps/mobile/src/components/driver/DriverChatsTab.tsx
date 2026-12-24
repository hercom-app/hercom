import { useCallback, useEffect, useState } from "react";
import {
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useMutation, useQuery } from "convex/react";
import { api } from "@proyecto/backend";
import type { Doc, Id } from "@proyecto/backend/dataModel";
import { SupportChatScreen } from "../../screens/SupportChatScreen";
import { TripChatSheet } from "../TripChatSheet";
import { DrawerIcon, type DrawerIconName } from "../DrawerIcons";
import { useAppTheme } from "../../contexts/ThemeContext";
import { HERCOM_COLORS, MOBILITY, POPPINS } from "../../constants/theme";
import { toPeopleAddress } from "../../lib/googleGeocoding";
import { useDriverTopInset } from "./DriverShellInset";
import { canUseTripChat } from "../../lib/tripCallWindow";
import { AccountScreenHeader } from "../client/ClientAccountUi";
import { useAndroidBackHandler } from "../../hooks/useAndroidBackHandler";

export type ChatsSection =
  | "inbox"
  | "soporte"
  | "hercom"
  | "novedades"
  | "advertencias"
  | "empresa";

type DriverChatsTabProps = {
  section: ChatsSection;
  onSectionChange: (section: ChatsSection) => void;
  notifications: Doc<"notifications">[] | undefined;
  unreadNotifications: number;
  services: Doc<"services">[] | undefined;
  onOpenRadius: () => void;
  onOpenWallet: () => void;
  onOpenSafety: () => void;
};

const HERCOM_TYPES = new Set<Doc<"notifications">["type"]>([
  "offer_received",
  "trip_confirmed_driver",
  "driver_heading_pickup",
  "driver_arrived_pickup",
  "advance_confirmed",
  "advance_sent",
  "advance_timeout",
  "pickup_reminder_3h",
  "pickup_reminder_2h",
  "trip_route_updated",
  "trip_extended",
  "extension_requested",
  "extension_countered",
  "extension_accepted",
  "extension_rejected",
  "service_message",
  "trip_call",
]);

const NEWS = [
  {
    title: "Radio de ofertas",
    body: "Puedes recibir solicitudes a 5, 10, 15 o 20 km.",
  },
  {
    title: "Tarifa nocturna",
    body: "Entre las 23:00 y las 05:00 el servicio usa la tarifa de noche.",
  },
  {
    title: "Recarga de billetera",
    body: "Desde Dinero puedes recargar saldo para seguir ofertando.",
  },
] as const;

function formatWhen(timestamp: number): string {
  return new Intl.DateTimeFormat("es-PE", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(timestamp));
}

function ChannelRow({
  icon,
  iconBg,
  iconColor,
  title,
  subtitle,
  time,
  badge,
  onPress,
}: {
  icon: DrawerIconName;
  iconBg: string;
  iconColor: string;
  title: string;
  subtitle: string;
  time?: string;
  badge?: number;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.75}
      accessibilityRole="button"
      accessibilityLabel={title}
      style={{
        flexDirection: "row",
        alignItems: "center",
        paddingVertical: 14,
        gap: 12,
      }}
    >
      <View
        style={{
          width: 48,
          height: 48,
          borderRadius: 24,
          backgroundColor: iconBg,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <DrawerIcon name={icon} color={iconColor} size={22} />
      </View>
      <View style={{ flex: 1 }}>
        <Text
          style={{
            fontFamily: POPPINS.semibold,
            fontSize: 16,
            color: MOBILITY.ink,
          }}
        >
          {title}
        </Text>
        <Text
          numberOfLines={1}
          style={{
            marginTop: 2,
            fontFamily: POPPINS.regular,
            fontSize: 14,
            color: MOBILITY.muted,
          }}
        >
          {subtitle}
        </Text>
      </View>
      <View style={{ alignItems: "flex-end", gap: 6 }}>
        {time !== undefined ? (
          <Text
            style={{
              fontFamily: POPPINS.regular,
              fontSize: 12,
              color: MOBILITY.muted,
            }}
          >
            {time}
          </Text>
        ) : null}
        {badge !== undefined && badge > 0 ? (
          <View
            style={{
              minWidth: 20,
              height: 20,
              paddingHorizontal: 6,
              borderRadius: 10,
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
        ) : (
          <DrawerIcon name="chevron" color={HERCOM_COLORS.iconMuted} size={18} />
        )}
      </View>
    </TouchableOpacity>
  );
}

/** Bandeja de mensajes del chofer. El cliente no usa esta pantalla. */
export function DriverChatsTab({
  section,
  onSectionChange,
  notifications,
  unreadNotifications,
  services,
  onOpenRadius,
  onOpenWallet,
  onOpenSafety,
}: DriverChatsTabProps) {
  const { colors } = useAppTheme();
  const topInset = useDriverTopInset(8);
  const supportUnread = useQuery(api.support.getMyUnreadCount) ?? 0;
  const supportThread = useQuery(api.support.getMine);
  const markTypesAsRead = useMutation(api.notifications.markTypesAsRead);
  const markServiceChatRead = useMutation(api.notifications.markServiceChatRead);
  const [openServiceId, setOpenServiceId] = useState<Id<"services"> | null>(null);
  const list = notifications ?? [];
  const hercomNotes = list.filter((item) => HERCOM_TYPES.has(item.type));
  const hercomUnread = hercomNotes.filter((item) => item.readAt === undefined).length;
  const latestHercom = hercomNotes[0];
  const tripChats = (services ?? []).filter(
    (service) =>
      service.driverId !== undefined && canUseTripChat(service.status),
  );
  const openTripChat = tripChats.find((service) => service._id === openServiceId);

  useEffect(() => {
    if (openServiceId !== null && openTripChat === undefined) {
      setOpenServiceId(null);
    }
  }, [openServiceId, openTripChat]);

  useEffect(() => {
    if (openServiceId === null) {
      return;
    }
    void markServiceChatRead({ serviceId: openServiceId });
  }, [markServiceChatRead, openServiceId]);

  const handleAndroidBack = useCallback(() => {
    if (openServiceId !== null) {
      setOpenServiceId(null);
      return true;
    }
    if (section !== "inbox") {
      onSectionChange("inbox");
      return true;
    }
    return false;
  }, [openServiceId, section, onSectionChange]);

  useAndroidBackHandler(handleAndroidBack);

  function openSection(next: ChatsSection) {
    if (next === "hercom" && unreadNotifications > 0) {
      void markTypesAsRead({ types: [...HERCOM_TYPES] });
    }
    onSectionChange(next);
  }

  const detailTitle =
    section === "soporte"
      ? "Servicio de soporte"
      : section === "hercom"
        ? "Hercom"
        : section === "novedades"
          ? "Novedades"
          : section === "advertencias"
            ? "Advertencias"
            : section === "empresa"
              ? "De la empresa asociada"
              : "Mensajes";

  return (
    <View style={{ flex: 1, backgroundColor: MOBILITY.canvas }}>
      {section !== "inbox" ? (
        <View style={{ paddingTop: topInset, backgroundColor: MOBILITY.canvas }}>
          <AccountScreenHeader
            title={detailTitle}
            onBack={() => onSectionChange("inbox")}
          />
        </View>
      ) : (
        <View
          style={{
            paddingTop: topInset,
            paddingHorizontal: 20,
            paddingBottom: 8,
            backgroundColor: MOBILITY.canvas,
          }}
        >
          <Text
            style={{
              fontFamily: POPPINS.bold,
              fontSize: 32,
              color: MOBILITY.ink,
            }}
          >
            {detailTitle}
          </Text>
        </View>
      )}

      {openServiceId !== null && (
        <TripChatSheet
          visible
          serviceId={openServiceId}
          onClose={() => setOpenServiceId(null)}
        />
      )}

      {section === "soporte" ? (
        <SupportChatScreen embedded />
      ) : section === "inbox" ? (
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 32 }}
        >
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{
              paddingHorizontal: 16,
              paddingTop: 8,
              paddingBottom: 8,
              gap: 12,
            }}
          >
            <NewsCard
              title="Radio de ofertas"
              body="Elige 5, 10, 15 o 20 km"
              onPress={onOpenRadius}
            />
            <NewsCard
              title="Billetera"
              body="Recarga saldo para ofertar"
              onPress={onOpenWallet}
            />
            <NewsCard
              title="Seguridad"
              body="SAMU, policía y bomberos"
              onPress={onOpenSafety}
            />
          </ScrollView>

          <View
            style={{
              marginTop: 8,
              marginHorizontal: 16,
              paddingHorizontal: 16,
              borderRadius: MOBILITY.radius.card,
              backgroundColor: MOBILITY.surface,
              borderWidth: 1,
              borderColor: MOBILITY.border,
            }}
          >
            <ChannelRow
              icon="chat"
              iconBg={HERCOM_COLORS.successSoft}
              iconColor={HERCOM_COLORS.success}
              title="Servicio de soporte"
              subtitle={
                supportThread?.lastMessagePreview?.trim() ||
                "Escríbenos y te respondemos"
              }
              badge={supportUnread}
              onPress={() => openSection("soporte")}
            />
            <View style={{ height: 1, backgroundColor: MOBILITY.border }} />
            <ChannelRow
              icon="bell"
              iconBg={MOBILITY.well}
              iconColor={MOBILITY.ink}
              title="Hercom"
              subtitle={
                latestHercom?.message ?? "Avisos de tus viajes y ofertas"
              }
              time={
                latestHercom !== undefined
                  ? formatWhen(latestHercom.createdAt)
                  : undefined
              }
              badge={hercomUnread}
              onPress={() => openSection("hercom")}
            />
            <View style={{ height: 1, backgroundColor: MOBILITY.border }} />
            <ChannelRow
              icon="clipboard"
              iconBg={HERCOM_COLORS.primarySoft}
              iconColor={HERCOM_COLORS.primary}
              title="Novedades"
              subtitle="Radio, tarifa nocturna y billetera"
              onPress={() => openSection("novedades")}
            />
            <View style={{ height: 1, backgroundColor: MOBILITY.border }} />
            <ChannelRow
              icon="shield"
              iconBg={HERCOM_COLORS.warningSoft}
              iconColor={HERCOM_COLORS.warning}
              title="Advertencias"
              subtitle="Avisos sobre tu cuenta de chofer"
              onPress={() => openSection("advertencias")}
            />
            <View style={{ height: 1, backgroundColor: MOBILITY.border }} />
            <ChannelRow
              icon="car"
              iconBg={HERCOM_COLORS.primarySoft}
              iconColor={HERCOM_COLORS.primary}
              title="De la empresa asociada"
              subtitle="Mensajes de la empresa de tu región"
              onPress={() => openSection("empresa")}
            />
          </View>

          {tripChats.length > 0 ? (
            <View
              style={{
                marginTop: 16,
                marginHorizontal: 16,
                paddingHorizontal: 16,
                borderRadius: MOBILITY.radius.card,
                backgroundColor: MOBILITY.surface,
                borderWidth: 1,
                borderColor: MOBILITY.border,
              }}
            >
              {tripChats.map((service, index) => (
                <View key={service._id}>
                  {index > 0 ? (
                    <View style={{ height: 1, backgroundColor: MOBILITY.border }} />
                  ) : null}
                  <ChannelRow
                    icon="navigate"
                    iconBg={MOBILITY.well}
                    iconColor={MOBILITY.ink}
                    title="Chat del viaje"
                    subtitle={`${toPeopleAddress(service.origin.address)} → ${toPeopleAddress(service.destination.address)}`}
                    onPress={() => setOpenServiceId(service._id)}
                  />
                </View>
              ))}
            </View>
          ) : null}
        </ScrollView>
      ) : (
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ padding: 16, paddingBottom: 32 }}
        >
          {section === "novedades"
            ? NEWS.map((item) => (
                <View
                  key={item.title}
                  style={{
                    marginBottom: 12,
                    padding: 16,
                    borderRadius: MOBILITY.radius.card,
                    backgroundColor: MOBILITY.surface,
                    borderWidth: 1,
                    borderColor: MOBILITY.border,
                  }}
                >
                  <Text
                    style={{
                      fontFamily: POPPINS.semibold,
                      fontSize: 16,
                      color: MOBILITY.ink,
                    }}
                  >
                    {item.title}
                  </Text>
                  <Text
                    style={{
                      marginTop: 6,
                      fontFamily: POPPINS.regular,
                      fontSize: 15,
                      lineHeight: 22,
                      color: colors.text,
                    }}
                  >
                    {item.body}
                  </Text>
                </View>
              ))
            : null}

          {section === "hercom" ? (
            hercomNotes.length === 0 ? (
              <EmptyNote text="Todavía no hay avisos de Hercom." />
            ) : (
              hercomNotes.map((notification) => (
                <View
                  key={notification._id}
                  style={{
                    marginBottom: 12,
                    padding: 16,
                    borderRadius: MOBILITY.radius.card,
                    backgroundColor: MOBILITY.surface,
                    borderWidth: 1,
                    borderColor: MOBILITY.border,
                  }}
                >
                  <Text
                    style={{
                      fontFamily: POPPINS.semibold,
                      fontSize: 16,
                      color: MOBILITY.ink,
                    }}
                  >
                    {notification.title}
                  </Text>
                  <Text
                    style={{
                      marginTop: 4,
                      fontFamily: POPPINS.regular,
                      fontSize: 15,
                      lineHeight: 21,
                      color: colors.text,
                    }}
                  >
                    {notification.message}
                  </Text>
                  <Text
                    style={{
                      marginTop: 6,
                      fontFamily: POPPINS.regular,
                      fontSize: 13,
                      color: MOBILITY.muted,
                    }}
                  >
                    {formatWhen(notification.createdAt)}
                  </Text>
                </View>
              ))
            )
          ) : null}

          {section === "advertencias" ? (
            <EmptyNote text="No tienes advertencias." />
          ) : null}
          {section === "empresa" ? (
            <EmptyNote text="Aún no hay mensajes de la empresa de tu región." />
          ) : null}
        </ScrollView>
      )}
    </View>
  );
}

function NewsCard({
  title,
  body,
  onPress,
}: {
  title: string;
  body: string;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.8}
      accessibilityRole="button"
      accessibilityLabel={title}
      style={{
        width: 148,
        minHeight: 148,
        padding: 14,
        borderRadius: MOBILITY.radius.card,
        backgroundColor: MOBILITY.surface,
        borderWidth: 1,
        borderColor: MOBILITY.border,
        justifyContent: "space-between",
      }}
    >
      <View
        style={{
          width: 44,
          height: 44,
          borderRadius: 22,
          backgroundColor: HERCOM_COLORS.primarySoft,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <DrawerIcon name="trend" color={HERCOM_COLORS.primary} size={22} />
      </View>
      <View>
        <Text
          style={{
            fontFamily: POPPINS.semibold,
            fontSize: 15,
            color: MOBILITY.ink,
          }}
        >
          {title}
        </Text>
        <Text
          style={{
            marginTop: 4,
            fontFamily: POPPINS.regular,
            fontSize: 13,
            lineHeight: 18,
            color: MOBILITY.muted,
          }}
        >
          {body}
        </Text>
      </View>
    </TouchableOpacity>
  );
}

function EmptyNote({ text }: { text: string }) {
  return (
    <View
      style={{
        padding: 20,
        borderRadius: MOBILITY.radius.card,
        backgroundColor: MOBILITY.surface,
        borderWidth: 1,
        borderColor: MOBILITY.border,
      }}
    >
      <Text
        style={{
          fontFamily: POPPINS.regular,
          fontSize: 15,
          lineHeight: 22,
          color: MOBILITY.muted,
        }}
      >
        {text}
      </Text>
    </View>
  );
}
