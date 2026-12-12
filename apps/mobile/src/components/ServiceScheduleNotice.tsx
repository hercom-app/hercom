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
function NightRateCopy({
  hourlyRate,
  rest,
  color,
}: {
  hourlyRate: number | null | undefined;
  rest: string;
  color: string;
}) {
  const amount =
    hourlyRate !== null && hourlyRate !== undefined ? `S/${hourlyRate}/h` : null;
  return (
    <Text
      style={{
        fontFamily: POPPINS.medium,
        fontSize: 13,
        lineHeight: 18,
        color,
      }}
    >
      {"Tarifa nocturna"}
      {amount !== null ? (
        <Text style={{ fontFamily: POPPINS.bold }}>{` ${amount}`}</Text>
      ) : null}
      {`: ${rest}`}
    </Text>
  );
}

export function ServiceScheduleNotice({
  scheduledPickupAt,
  nightRate = false,
  hourlyRate,
  audience,
  plain = false,
}: ScheduleFields & { audience: "client" | "driver"; plain?: boolean }) {
  const { colors } = useAppTheme();
  const hasStart = scheduledPickupAt !== null && scheduledPickupAt !== undefined;
  if (!hasStart && !nightRate) {
    return null;
  }
  const nightRest =
    audience === "client"
      ? "el servicio empieza en horario nocturno y esa tarifa rige todo el tiempo contratado."
      : "el servicio empieza en horario nocturno. El monto ya incluye la tarifa nocturna.";
  const ink = plain ? HERCOM_COLORS.textSecondary : HERCOM_COLORS.primary;
  return (
    <View
      style={
        plain
          ? { gap: 4 }
          : {
              marginBottom: 12,
              borderRadius: 14,
              paddingHorizontal: 12,
              paddingVertical: 10,
              gap: 4,
              backgroundColor: colors.surfaceSunken,
            }
      }
    >
      {hasStart ? (
        <Text
          style={{
            fontFamily: POPPINS.semibold,
            fontSize: 14,
            lineHeight: 20,
            color: plain ? HERCOM_COLORS.text : colors.textStrong,
          }}
        >
          {`Inicio del servicio: ${formatScheduledPickup(scheduledPickupAt)}`}
        </Text>
      ) : null}
      {nightRate ? (
        plain ? (
          <NightRateCopy hourlyRate={hourlyRate} rest={nightRest} color={ink} />
        ) : (
          <Text
            style={{
              fontFamily: POPPINS.medium,
              fontSize: 13,
              color: HERCOM_COLORS.primary,
            }}
          >
            {`${rateLabel(hourlyRate)}: ${nightRest}`}
          </Text>
        )
      ) : null}
    </View>
  );
}
