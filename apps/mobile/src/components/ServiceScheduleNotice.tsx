import { Text, View } from "react-native";
import { useAppTheme } from "../contexts/ThemeContext";
import { HERCOM_COLORS, POPPINS } from "../constants/theme";
import { formatScheduledPickup } from "../lib/scheduledPickup";

type ScheduleFields = {
  scheduledPickupAt?: number | null;
  nightRate?: boolean;
  hourlyRate?: number | null;
};

function rateLabel(hourlyRate: number | null | undefined): string {
  return hourlyRate !== null && hourlyRate !== undefined
    ? `Tarifa nocturna S/${hourlyRate}/h`
    : "Tarifa nocturna";
}

/**
 * Una línea para tarjetas compactas: hora de inicio y, si aplica, la tarifa nocturna.
 * No renderiza nada en pedidos antiguos que no traen hora ni tarifa.
 */
export function ServiceScheduleLine({
  scheduledPickupAt,
  nightRate = false,
  hourlyRate,
}: ScheduleFields) {
  const { colors } = useAppTheme();
  const hasStart = scheduledPickupAt !== null && scheduledPickupAt !== undefined;
  if (!hasStart && !nightRate) {
    return null;
  }
  return (
    <Text
      numberOfLines={1}
      style={{ fontFamily: POPPINS.medium, fontSize: 13, color: colors.steel }}
    >
      {hasStart ? `Inicio ${formatScheduledPickup(scheduledPickupAt)}` : ""}
      {nightRate ? (
        <Text style={{ fontFamily: POPPINS.semibold, color: HERCOM_COLORS.primary }}>
          {`${hasStart ? "  ·  " : ""}${rateLabel(hourlyRate)}`}
        </Text>
      ) : null}
    </Text>
  );
}

/**
 * Aviso completo para el cliente y el chofer en el detalle del viaje.
 * Explica cuándo empieza el servicio y, si es de noche, que rige la tarifa nocturna.
 */
export function ServiceScheduleNotice({
  scheduledPickupAt,
  nightRate = false,
  hourlyRate,
  audience,
}: ScheduleFields & { audience: "client" | "driver" }) {
  const { colors } = useAppTheme();
  const hasStart = scheduledPickupAt !== null && scheduledPickupAt !== undefined;
  if (!hasStart && !nightRate) {
    return null;
  }
  const nightText =
    audience === "client"
      ? `${rateLabel(hourlyRate)}: el servicio empieza en horario nocturno y esa tarifa rige todo el tiempo contratado.`
      : `${rateLabel(hourlyRate)}: el servicio empieza en horario nocturno. El monto ya incluye la tarifa nocturna.`;
  return (
    <View
      style={{
        marginBottom: 12,
        borderRadius: 14,
        paddingHorizontal: 12,
        paddingVertical: 10,
        gap: 4,
        backgroundColor: colors.surfaceSunken,
      }}
    >
      {hasStart ? (
        <Text
          style={{ fontFamily: POPPINS.semibold, fontSize: 14, color: colors.textStrong }}
        >
          {`Inicio del servicio: ${formatScheduledPickup(scheduledPickupAt)}`}
        </Text>
      ) : null}
      {nightRate ? (
        <Text
          style={{
            fontFamily: POPPINS.medium,
            fontSize: 13,
            color: HERCOM_COLORS.primary,
          }}
        >
          {nightText}
        </Text>
      ) : null}
    </View>
  );
}
