import { useMemo } from "react";
import { Pressable, Text, View } from "react-native";
import {
  clampScheduledPickupAt,
  formatScheduledPickup,
  minimumScheduledPickupAt,
} from "../../lib/scheduledPickup";
import { HERCOM_COLORS, POPPINS } from "../../constants/theme";
import { ClockGlyph } from "./RouteIcons";

const STEP_MS = 30 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

type ServiceSchedulePickerProps = {
  value: number;
  onChange: (timestamp: number) => void;
  disabled?: boolean;
  /** Aviso de tarifa según el horario elegido (p. ej. franja nocturna). */
  rateHint?: { text: string; night: boolean } | null;
};

function startOfLocalDay(timestamp: number): number {
  const date = new Date(timestamp);
  date.setHours(0, 0, 0, 0);
  return date.getTime();
}

function dayLabel(timestamp: number): string {
  const today = startOfLocalDay(Date.now());
  const day = startOfLocalDay(timestamp);
  if (day === today) {
    return "Hoy";
  }
  if (day === today + DAY_MS) {
    return "Mañana";
  }
  return new Intl.DateTimeFormat("es-PE", {
    timeZone: "America/Lima",
    weekday: "short",
    day: "numeric",
    month: "short",
  }).format(new Date(timestamp));
}

function shiftKeepingClock(base: number, dayDelta: number): number {
  const date = new Date(base);
  date.setDate(date.getDate() + dayDelta);
  return clampScheduledPickupAt(date.getTime());
}

/** Fecha y hora del servicio (compatible con EAS Update, sin módulo nativo). */
export function ServiceSchedulePicker({
  value,
  onChange,
  disabled = false,
  rateHint = null,
}: ServiceSchedulePickerProps) {
  const timeLabel = useMemo(
    () =>
      new Intl.DateTimeFormat("es-PE", {
        timeZone: "America/Lima",
        hour: "2-digit",
        minute: "2-digit",
      }).format(new Date(value)),
    [value],
  );

  function bumpTime(direction: -1 | 1) {
    onChange(clampScheduledPickupAt(value + direction * STEP_MS));
  }

  function bumpDay(direction: -1 | 1) {
    onChange(shiftKeepingClock(value, direction));
  }

  const minAt = minimumScheduledPickupAt();
  const canShiftTimeBack =
    clampScheduledPickupAt(value - STEP_MS) < value;
  const canShiftDayBack = shiftKeepingClock(value, -1) < value;

  return (
    <View className="mb-3">
      <Text
        style={{
          fontFamily: POPPINS.semibold,
          fontSize: 14,
          color: HERCOM_COLORS.text,
          marginBottom: 8,
        }}
      >
        ¿Cuándo lo necesitas?
      </Text>
      <View
        style={{
          backgroundColor: "#F4F5F7",
          borderRadius: 16,
          paddingHorizontal: 14,
          paddingVertical: 12,
          opacity: disabled ? 0.6 : 1,
        }}
      >
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 10,
            marginBottom: 10,
          }}
        >
          <ClockGlyph size={22} color={HERCOM_COLORS.primary} />
          <View style={{ flex: 1 }}>
            <Text
              style={{
                fontFamily: POPPINS.medium,
                fontSize: 12,
                color: HERCOM_COLORS.textMuted,
              }}
            >
              Fecha y hora del servicio
            </Text>
            <Text
              style={{
                marginTop: 2,
                fontFamily: POPPINS.semibold,
                fontSize: 16,
                color: HERCOM_COLORS.text,
              }}
            >
              {formatScheduledPickup(value)}
            </Text>
          </View>
        </View>

        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <StepButton
            label="−"
            disabled={disabled || !canShiftDayBack}
            onPress={() => bumpDay(-1)}
          />
          <Text
            style={{
              flex: 1,
              textAlign: "center",
              fontFamily: POPPINS.semibold,
              fontSize: 15,
              color: HERCOM_COLORS.text,
            }}
          >
            {dayLabel(value)}
          </Text>
          <StepButton
            label="+"
            disabled={disabled}
            onPress={() => bumpDay(1)}
          />
        </View>

        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 8,
            marginTop: 8,
          }}
        >
          <StepButton
            label="−"
            disabled={disabled || !canShiftTimeBack}
            onPress={() => bumpTime(-1)}
          />
          <Text
            style={{
              flex: 1,
              textAlign: "center",
              fontFamily: POPPINS.semibold,
              fontSize: 15,
              color: HERCOM_COLORS.text,
            }}
          >
            {timeLabel}
          </Text>
          <StepButton
            label="+"
            disabled={disabled}
            onPress={() => bumpTime(1)}
          />
        </View>
        <Text
          style={{
            marginTop: 8,
            fontFamily: POPPINS.regular,
            fontSize: 12,
            color: HERCOM_COLORS.textMuted,
          }}
        >
          Lo más pronto: 1 hora desde ahora (
          {new Intl.DateTimeFormat("es-PE", {
            timeZone: "America/Lima",
            hour: "2-digit",
            minute: "2-digit",
          }).format(new Date(minAt))}
          ). Pasos de 30 min hacia adelante.
        </Text>
        {rateHint !== null && (
          <Text
            style={{
              marginTop: 8,
              fontFamily: POPPINS.semibold,
              fontSize: 12,
              color: rateHint.night ? HERCOM_COLORS.primary : HERCOM_COLORS.textMuted,
            }}
          >
            {rateHint.text}
          </Text>
        )}
      </View>
    </View>
  );
}

function StepButton({
  label,
  disabled,
  onPress,
}: {
  label: string;
  disabled: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={{
        width: 40,
        height: 40,
        borderRadius: 12,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: disabled ? "#E5E7EB" : "#FFFFFF",
      }}
    >
      <Text
        style={{
          fontFamily: POPPINS.bold,
          fontSize: 20,
          lineHeight: 22,
          color: disabled ? HERCOM_COLORS.textMuted : HERCOM_COLORS.primary,
        }}
      >
        {label}
      </Text>
    </Pressable>
  );
}