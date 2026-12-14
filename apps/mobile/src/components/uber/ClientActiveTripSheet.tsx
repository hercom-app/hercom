import { useState, type ReactNode } from "react";
import { ScrollView, Text, View } from "react-native";
import { useQuery } from "convex/react";
import { api } from "@proyecto/backend";
import type { Doc } from "@proyecto/backend/dataModel";
import { AdvancePayoutModal } from "../AdvancePayoutModal";
import { UberBottomSheet } from "./UberBottomSheet";
import { TripEtaHeader } from "./TripEtaHeader";
import { TripSecurityPin } from "./TripSecurityPin";
import { DriverInfoCard } from "./DriverInfoCard";
import { HERCOM_COLORS, POPPINS, TYPE } from "../../constants/theme";

const ETA_BY_STATUS: Partial<Record<Doc<"services">["status"], string>> = {
  pending: "Buscando chofer",
  assigned: "Chofer asignado",
  heading_to_pickup: "En camino al recojo",
  arrived_pickup: "Llegó el servicio",
  in_progress: "Viaje en curso",
  en_route: "En ruta",
  arrived_destination: "Llegó al destino",
};

type ClientActiveTripSheetProps = {
  service: Doc<"services"> & {
    driverName?: string;
    driverPhotoUrl?: string | null;
  };
  sheetHeight: number;
  children: ReactNode;
};

/** Sheet de viaje activo — ETA, PIN, chofer, acciones. */
export function ClientActiveTripSheet({
  service,
  sheetHeight,
  children,
}: ClientActiveTripSheetProps) {
  const [profileOpen, setProfileOpen] = useState(false);
  const driverProfile = useQuery(
    api.drivers.getPayoutForClientService,
    service.driverId !== undefined ? { serviceId: service._id } : "skip",
  );
  const etaLabel = ETA_BY_STATUS[service.status] ?? "Tu viaje";
  const showPin =
    service.securityCode !== undefined &&
    service.status !== "finished" &&
    service.status !== "cancelled" &&
    service.status !== "arrived_destination";
  const showDriver =
    service.driverName !== undefined &&
    service.status !== "pending" &&
    service.status !== "cancelled";

  return (
    <UberBottomSheet height={sheetHeight}>
      <TripEtaHeader label="" highlight={etaLabel} />
      <ScrollView
        style={{ flex: 1 }}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 24 }}
      >
        {showPin && (
          <TripSecurityPin
            pin={service.securityCode!}
            inset={false}
            style={{ marginBottom: 8, paddingVertical: 8 }}
          />
        )}
        {showDriver && (
          <DriverInfoCard
            driverName={service.driverName!}
            avatarUrl={driverProfile?.photoUrl ?? service.driverPhotoUrl}
            phone={driverProfile?.phone}
            onPressAvatar={() => setProfileOpen(true)}
            verified
            compact
            style={{ marginHorizontal: 0, marginBottom: 8 }}
          />
        )}
        {children}
      </ScrollView>
      <AdvancePayoutModal
        visible={profileOpen}
        onClose={() => setProfileOpen(false)}
        payout={driverProfile ?? null}
      />
    </UberBottomSheet>
  );
}

/** Precio / pago al pie del sheet. */
export function TripPriceFooter({
  label,
  price,
  paymentMethod = "Efectivo",
}: {
  label: string;
  price: string;
  paymentMethod?: string;
}) {
  return (
    <View
      className="mx-4 mt-2 flex-row items-center justify-between border-t px-1 pt-3"
      style={{ borderTopColor: HERCOM_COLORS.border }}
    >
      <View>
        <Text
          style={{
            fontFamily: POPPINS.semibold,
            fontSize: TYPE.body,
            color: HERCOM_COLORS.text,
          }}
        >
          {label}
        </Text>
        <Text
          style={{
            fontFamily: POPPINS.bold,
            fontSize: TYPE.headline,
            color: HERCOM_COLORS.text,
            marginTop: 2,
          }}
        >
          {price}
        </Text>
      </View>
      <View className="items-end">
        <Text
          style={{
            fontFamily: POPPINS.regular,
            fontSize: TYPE.caption,
            color: HERCOM_COLORS.textMuted,
          }}
        >
          {paymentMethod}
        </Text>
      </View>
    </View>
  );
}
