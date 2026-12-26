import { useEffect, useState } from "react";
import {
  Image,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useQuery } from "convex/react";
import { Ionicons } from "@expo/vector-icons";
import { api } from "@proyecto/backend";
import type { Doc } from "@proyecto/backend/dataModel";
import { AdvancePayoutModal } from "../AdvancePayoutModal";
import { TripSecurityPin } from "../mobility/TripSecurityPin";
import { FloatingCircleButton } from "../mobility/FloatingCircleButton";
import { DriverInfoCard } from "../mobility/DriverInfoCard";
import { ELEVATION, HERCOM_COLORS, MOBILITY, POPPINS } from "../../constants/theme";
import {
  formatPickupGraceCountdown,
  formatPickupGraceMinutes,
  getPickupGraceState,
  PICKUP_CLIENT_GRACE_MS,
} from "../../lib/pickupLeaveWindow";
import { useTripCall } from "../TripCallHost";
import { canPlaceTripCall } from "../../lib/tripCallWindow";
import { DrawerIcon } from "../DrawerIcons";

const mascot = require("../../../assets/images/hercom-mascot-3d.png");

type ServiceWithDriver = Doc<"services"> & {
  driverName?: string;
  driverPhotoUrl?: string | null;
};

type ClientDriverArrivedViewProps = {
  service: ServiceWithDriver;
  onBack: () => void;
  onShareArrival: () => void;
  style?: StyleProp<ViewStyle>;
};

export function ClientDriverArrivedView({
  service,
  onBack,
  onShareArrival,
  style,
}: ClientDriverArrivedViewProps) {
  const insets = useSafeAreaInsets();
  const { startCall } = useTripCall();
  const [profileOpen, setProfileOpen] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const driverProfile = useQuery(
    api.drivers.getPayoutForClientService,
    service.driverId !== undefined ? { serviceId: service._id } : "skip",
  );

  const arrivedAt = service.arrivedPickupAt;
  useEffect(() => {
    if (arrivedAt === undefined) {
      return;
    }
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [arrivedAt]);

  const grace =
    arrivedAt !== undefined
      ? getPickupGraceState(arrivedAt, now)
      : { phase: "grace" as const, graceRemainingMs: PICKUP_CLIENT_GRACE_MS, serviceElapsedMs: 0 };

  const canCall = canPlaceTripCall(service.status);
  const driverName = service.driverName ?? "Tu chofer";

  return (
    <View style={[{ flex: 1, backgroundColor: HERCOM_COLORS.canvas }, style]}>
      <View
        style={{
          flex: 1,
          backgroundColor: HERCOM_COLORS.primary,
          paddingTop: Math.max(insets.top, 12),
          paddingHorizontal: 20,
          overflow: "hidden",
        }}
      >
        <View style={{ flexDirection: "row", alignItems: "center" }}>
          <FloatingCircleButton accessibilityLabel="Volver" onPress={onBack}>
            <Ionicons name="chevron-back" size={26} color={HERCOM_COLORS.text} />
          </FloatingCircleButton>
          <View style={{ flex: 1 }} />
        </View>
        <Text
          style={{
            marginTop: 20,
            fontFamily: POPPINS.bold,
            fontSize: 30,
            lineHeight: 36,
            color: HERCOM_COLORS.white,
            maxWidth: "62%",
          }}
        >
          Tu chofer ya llegó
        </Text>
        <Text
          style={{
            marginTop: 8,
            fontFamily: POPPINS.regular,
            fontSize: 16,
            lineHeight: 22,
            color: "rgba(255,255,255,0.88)",
            maxWidth: "58%",
          }}
        >
          Tienes 5 minutos de espera en el punto. Luego corre el tiempo de tu servicio.
        </Text>
        <Image
          source={mascot}
          resizeMode="contain"
          accessibilityLabel="Mascota Hercom"
          style={{
            position: "absolute",
            right: -12,
            bottom: -28,
            width: 240,
            height: 300,
          }}
        />
      </View>

      <View
        style={{
          marginTop: -28,
          flex: 1.15,
          backgroundColor: HERCOM_COLORS.white,
          borderTopLeftRadius: 28,
          borderTopRightRadius: 28,
          ...ELEVATION.card,
        }}
      >
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{
            paddingHorizontal: 20,
            paddingTop: 24,
            paddingBottom: Math.max(insets.bottom, 20) + 12,
          }}
        >
          <Text
            style={{
              fontFamily: POPPINS.medium,
              fontSize: 14,
              lineHeight: 20,
              color: HERCOM_COLORS.textMuted,
            }}
          >
            {grace.phase === "grace" ? "Tiempo de espera" : "Tiempo de servicio"}
          </Text>
          {grace.phase === "grace" ? (
            <>
              <Text
                style={{
                  marginTop: 4,
                  fontFamily: POPPINS.bold,
                  fontSize: 48,
                  lineHeight: 52,
                  color: HERCOM_COLORS.text,
                  fontVariant: ["tabular-nums"],
                }}
              >
                {formatPickupGraceMinutes(grace.graceRemainingMs)}
              </Text>
              <Text
                style={{
                  marginTop: 2,
                  fontFamily: POPPINS.semibold,
                  fontSize: 18,
                  color: HERCOM_COLORS.primary,
                  fontVariant: ["tabular-nums"],
                }}
              >
                {formatPickupGraceCountdown(grace.graceRemainingMs)}
              </Text>
            </>
          ) : (
            <>
              <Text
                style={{
                  marginTop: 4,
                  fontFamily: POPPINS.bold,
                  fontSize: 32,
                  lineHeight: 38,
                  color: HERCOM_COLORS.text,
                }}
              >
                En curso
              </Text>
              <Text
                style={{
                  marginTop: 6,
                  fontFamily: POPPINS.regular,
                  fontSize: 15,
                  lineHeight: 21,
                  color: HERCOM_COLORS.textMuted,
                }}
              >
                {`Tu servicio lleva ${formatPickupGraceCountdown(grace.serviceElapsedMs)} desde que terminó la espera. Sube al vehículo.`}
              </Text>
            </>
          )}
          <Text
            style={{
              marginTop: 10,
              fontFamily: POPPINS.regular,
              fontSize: 13,
              lineHeight: 18,
              color: HERCOM_COLORS.textMuted,
            }}
          >
            Si pasan los 5 minutos, el tiempo contratado empieza aunque aún no subas.
          </Text>

          {service.securityCode !== undefined ? (
            <View style={{ marginTop: 20 }}>
              <TripSecurityPin
                pin={service.securityCode}
                title="Dile este código al chofer"
                inset={false}
              />
            </View>
          ) : null}

          {service.driverName !== undefined ? (
            <View
              style={{
                marginTop: 16,
                backgroundColor: HERCOM_COLORS.text,
                borderRadius: MOBILITY.radius.card,
                paddingVertical: 14,
                paddingHorizontal: 16,
                flexDirection: "row",
                alignItems: "center",
                gap: 12,
              }}
            >
              <View style={{ flex: 1 }}>
                <Text
                  style={{
                    fontFamily: POPPINS.medium,
                    fontSize: 12,
                    color: "rgba(255,255,255,0.72)",
                  }}
                >
                  Chofer Hercom
                </Text>
                <Text
                  style={{
                    marginTop: 2,
                    fontFamily: POPPINS.bold,
                    fontSize: 18,
                    color: HERCOM_COLORS.white,
                  }}
                >
                  {driverName}
                </Text>
              </View>
              <TouchableOpacity
                onPress={onShareArrival}
                activeOpacity={0.85}
                accessibilityRole="button"
                accessibilityLabel="Compartir llegada"
                style={{
                  backgroundColor: HERCOM_COLORS.white,
                  borderRadius: 999,
                  paddingHorizontal: 14,
                  paddingVertical: 8,
                }}
              >
                <Text style={{ fontFamily: POPPINS.semibold, fontSize: 14, color: HERCOM_COLORS.text }}>
                  Compartir
                </Text>
              </TouchableOpacity>
            </View>
          ) : null}

          {service.driverName !== undefined ? (
            <DriverInfoCard
              driverName={service.driverName}
              avatarUrl={driverProfile?.photoUrl ?? service.driverPhotoUrl}
              phone={driverProfile?.phone}
              onPressAvatar={() => setProfileOpen(true)}
              verified
              compact
              style={{ marginTop: 12, marginHorizontal: 0 }}
            />
          ) : null}

          <View style={{ flexDirection: "row", gap: 10, marginTop: 16 }}>
            {canCall ? (
              <TouchableOpacity
                onPress={() => void startCall(service._id)}
                activeOpacity={0.85}
                accessibilityRole="button"
                accessibilityLabel="Llamar por internet"
                style={{
                  flex: 1,
                  minHeight: 52,
                  borderRadius: MOBILITY.radius.control,
                  backgroundColor: HERCOM_COLORS.primary,
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 8,
                }}
              >
                <DrawerIcon name="phone" color={HERCOM_COLORS.white} size={18} />
                <Text style={{ fontFamily: POPPINS.semibold, fontSize: 16, color: HERCOM_COLORS.white }}>
                  Llamar
                </Text>
              </TouchableOpacity>
            ) : null}
            <TouchableOpacity
              onPress={onShareArrival}
              activeOpacity={0.85}
              accessibilityRole="button"
              accessibilityLabel="Compartir llegada del chofer"
              style={{
                flex: 1,
                minHeight: 52,
                borderRadius: MOBILITY.radius.control,
                backgroundColor: HERCOM_COLORS.surfaceMuted,
                borderWidth: 1,
                borderColor: HERCOM_COLORS.border,
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "center",
                gap: 6,
              }}
            >
              <Text style={{ fontFamily: POPPINS.semibold, fontSize: 16, color: HERCOM_COLORS.text }}>
                Compartir llegada
              </Text>
              <Ionicons name="arrow-forward" size={18} color={HERCOM_COLORS.text} />
            </TouchableOpacity>
          </View>
        </ScrollView>
      </View>

      <AdvancePayoutModal
        visible={profileOpen}
        onClose={() => setProfileOpen(false)}
        payout={driverProfile ?? null}
      />
    </View>
  );
}
