import { Platform, Text, View } from "react-native";
import { DrawerIcon } from "./DrawerIcons";
import { HERCOM_COLORS, MOBILITY, POPPINS } from "../constants/theme";
import { PICKUP_LEAVE_TOO_EARLY_MESSAGE } from "../lib/pickupLeaveWindow";
import { formatScheduledPickup } from "../lib/scheduledPickup";

type PickupLeaveWindowNoticeProps = {
  /** Cuándo se habilita «Salir a recoger» (3 h antes del inicio). */
  leaveOpensAt?: number;
};

/** Aviso informativo: el chofer aún no puede salir a recoger. */
export function PickupLeaveWindowNotice({ leaveOpensAt }: PickupLeaveWindowNoticeProps) {
  const detail =
    leaveOpensAt !== undefined
      ? `Se abre el ${formatScheduledPickup(leaveOpensAt)}.`
      : PICKUP_LEAVE_TOO_EARLY_MESSAGE;

  return (
    <View
      style={{
        borderRadius: MOBILITY.radius.card,
        paddingHorizontal: 14,
        paddingVertical: 12,
        backgroundColor: HERCOM_COLORS.primarySoft,
        borderWidth: 1,
        borderColor: HERCOM_COLORS.primary,
        ...(Platform.OS === "ios"
          ? {
              shadowColor: HERCOM_COLORS.primary,
              shadowOffset: { width: 0, height: 4 },
              shadowOpacity: 0.28,
              shadowRadius: 12,
            }
          : { elevation: 4 }),
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 10 }}>
        <View
          style={{
            width: 36,
            height: 36,
            borderRadius: 12,
            backgroundColor: HERCOM_COLORS.white,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <DrawerIcon name="clock" color={HERCOM_COLORS.primary} size={18} />
        </View>
        <View style={{ flex: 1 }}>
          <Text
            style={{
              fontFamily: POPPINS.bold,
              fontSize: 15,
              lineHeight: 20,
              color: HERCOM_COLORS.primaryDark,
            }}
          >
            Todavía no es hora de salir
          </Text>
          <Text
            style={{
              marginTop: 4,
              fontFamily: POPPINS.regular,
              fontSize: 14,
              lineHeight: 20,
              color: HERCOM_COLORS.text,
            }}
          >
            {detail}
          </Text>
          <Text
            style={{
              marginTop: 4,
              fontFamily: POPPINS.medium,
              fontSize: 13,
              lineHeight: 18,
              color: HERCOM_COLORS.textMuted,
            }}
          >
            Puedes salir a recoger desde 3 horas antes del servicio.
          </Text>
        </View>
      </View>
    </View>
  );
}