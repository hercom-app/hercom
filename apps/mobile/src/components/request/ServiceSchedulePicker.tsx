import { useMemo, useState, type ReactNode } from "react";
import {
  Modal,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import {
  clampScheduledPickupAt,
  formatScheduledPickup,
  maximumScheduledPickupAt,
  minimumScheduledPickupAt,
  selectableServiceDays,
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
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(new Date(timestamp));
}

function mergeDayAndTime(dayStart: number, previousValue: number): number {
  const prev = new Date(previousValue);
  const next = new Date(dayStart);
  next.setHours(prev.getHours(), prev.getMinutes(), 0, 0);
  return clampScheduledPickupAt(next.getTime());
}

function timeSlotsForDay(dayStart: number): number[] {
  const minAt = minimumScheduledPickupAt();
  const maxAt = maximumScheduledPickupAt();
  const slots: number[] = [];
  for (let cursor = dayStart; cursor < dayStart + DAY_MS; cursor += STEP_MS) {
    if (cursor < minAt || cursor > maxAt) {
      continue;
    }
    slots.push(cursor);
  }
  if (slots.length === 0) {
    const fallback = clampScheduledPickupAt(Math.max(dayStart, minAt));
    if (fallback >= dayStart && fallback < dayStart + DAY_MS) {
      slots.push(fallback);
    }
  }
  return slots;
}

/** Fecha y hora del servicio (calendario + lista de horas; sin flechas ±). */
export function ServiceSchedulePicker({
  value,
  onChange,
  disabled = false,
  rateHint = null,
}: ServiceSchedulePickerProps) {
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [timeOpen, setTimeOpen] = useState(false);

  const timeLabel = useMemo(
    () =>
      new Intl.DateTimeFormat("es-PE", {
        timeZone: "America/Lima",
        hour: "2-digit",
        minute: "2-digit",
      }).format(new Date(value)),
    [value],
  );

  const days = useMemo(() => selectableServiceDays(), []);
  const slots = useMemo(
    () => timeSlotsForDay(startOfLocalDay(value)),
    [value, timeOpen],
  );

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

        <Pressable
          disabled={disabled}
          onPress={() => setCalendarOpen(true)}
          style={{
            backgroundColor: "#FFFFFF",
            borderRadius: 14,
            paddingHorizontal: 14,
            paddingVertical: 12,
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <View>
            <Text
              style={{
                fontFamily: POPPINS.medium,
                fontSize: 12,
                color: HERCOM_COLORS.textMuted,
              }}
            >
              Fecha
            </Text>
            <Text
              style={{
                marginTop: 2,
                fontFamily: POPPINS.semibold,
                fontSize: 15,
                color: HERCOM_COLORS.text,
              }}
            >
              {dayLabel(value)}
            </Text>
          </View>
          <Text
            style={{
              fontFamily: POPPINS.semibold,
              fontSize: 14,
              color: HERCOM_COLORS.primary,
            }}
          >
            Elegir
          </Text>
        </Pressable>

        <Pressable
          disabled={disabled}
          onPress={() => setTimeOpen(true)}
          style={{
            marginTop: 8,
            backgroundColor: "#FFFFFF",
            borderRadius: 14,
            paddingHorizontal: 14,
            paddingVertical: 12,
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <View>
            <Text
              style={{
                fontFamily: POPPINS.medium,
                fontSize: 12,
                color: HERCOM_COLORS.textMuted,
              }}
            >
              Hora
            </Text>
            <Text
              style={{
                marginTop: 2,
                fontFamily: POPPINS.semibold,
                fontSize: 15,
                color: HERCOM_COLORS.text,
              }}
            >
              {timeLabel}
            </Text>
          </View>
          <Text
            style={{
              fontFamily: POPPINS.semibold,
              fontSize: 14,
              color: HERCOM_COLORS.primary,
            }}
          >
            Elegir
          </Text>
        </Pressable>

        <View
          style={{
            marginTop: 10,
            backgroundColor: HERCOM_COLORS.primarySoft,
            borderRadius: 12,
            borderWidth: 1,
            borderColor: "#BFDBFE",
            paddingHorizontal: 12,
            paddingVertical: 10,
            flexDirection: "row",
            alignItems: "flex-start",
            gap: 8,
          }}
        >
          <Text style={{ fontSize: 16, lineHeight: 20 }}>🛡️</Text>
          <Text
            style={{
              flex: 1,
              fontFamily: POPPINS.semibold,
              fontSize: 13,
              lineHeight: 18,
              color: HERCOM_COLORS.primary,
            }}
          >
            Reserva tu servicio con anticipación. Hercom estará listo para
            llevarte de nuevo a casa.
          </Text>
        </View>

        {rateHint !== null && (
          <View
            style={{
              marginTop: 8,
              backgroundColor: "#FEF2F2",
              borderRadius: 12,
              borderWidth: 1,
              borderColor: "#FECACA",
              paddingHorizontal: 12,
              paddingVertical: 10,
            }}
          >
            <Text
              style={{
                fontFamily: POPPINS.semibold,
                fontSize: 13,
                lineHeight: 18,
                color: "#DC2626",
              }}
            >
              {rateHint.text}
            </Text>
          </View>
        )}
      </View>

      <PickerModal
        visible={calendarOpen}
        title="Elige la fecha"
        onClose={() => setCalendarOpen(false)}
      >
        <CalendarGrid
          days={days}
          selectedDay={startOfLocalDay(value)}
          onSelectDay={(dayStart) => {
            onChange(mergeDayAndTime(dayStart, value));
            setCalendarOpen(false);
          }}
        />
      </PickerModal>

      <PickerModal
        visible={timeOpen}
        title="Elige la hora"
        onClose={() => setTimeOpen(false)}
      >
        {slots.map((slot) => {
          const label = new Intl.DateTimeFormat("es-PE", {
            timeZone: "America/Lima",
            hour: "2-digit",
            minute: "2-digit",
          }).format(new Date(slot));
          return (
            <PickerRow
              key={slot}
              label={label}
              selected={slot === value}
              onPress={() => {
                onChange(slot);
                setTimeOpen(false);
              }}
            />
          );
        })}
      </PickerModal>
    </View>
  );
}

function CalendarGrid({
  days,
  selectedDay,
  onSelectDay,
}: {
  days: number[];
  selectedDay: number;
  onSelectDay: (dayStart: number) => void;
}) {
  const monthLabel = new Intl.DateTimeFormat("es-PE", {
    timeZone: "America/Lima",
    month: "long",
    year: "numeric",
  }).format(new Date(days[0] ?? Date.now()));

  const weekdayHeaders = ["L", "M", "M", "J", "V", "S", "D"];
  const firstDay = days[0] ?? startOfLocalDay(Date.now());
  const gridStart = new Date(firstDay);
  const mondayOffset = (gridStart.getDay() + 6) % 7;
  gridStart.setDate(gridStart.getDate() - mondayOffset);

  const cells: { key: string; dayStart: number | null }[] = [];
  for (let index = 0; index < 42; index += 1) {
    const cellDate = new Date(gridStart);
    cellDate.setDate(gridStart.getDate() + index);
    const dayStart = startOfLocalDay(cellDate.getTime());
    const allowed = days.includes(dayStart);
    cells.push({
      key: String(dayStart),
      dayStart: allowed ? dayStart : null,
    });
  }

  return (
    <View style={{ paddingHorizontal: 12, paddingBottom: 8 }}>
      <Text
        style={{
          fontFamily: POPPINS.semibold,
          fontSize: 15,
          color: HERCOM_COLORS.text,
          textTransform: "capitalize",
          marginBottom: 10,
          textAlign: "center",
        }}
      >
        {monthLabel}
      </Text>
      <View style={{ flexDirection: "row", marginBottom: 6 }}>
        {weekdayHeaders.map((label, index) => (
          <Text
            key={`${label}-${index}`}
            style={{
              flex: 1,
              textAlign: "center",
              fontFamily: POPPINS.medium,
              fontSize: 12,
              color: HERCOM_COLORS.textMuted,
            }}
          >
            {label}
          </Text>
        ))}
      </View>
      <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
        {cells.map((cell) => {
          if (cell.dayStart === null) {
            return (
              <View
                key={cell.key}
                style={{ width: "14.28%", aspectRatio: 1, padding: 4 }}
              />
            );
          }
          const selected = cell.dayStart === selectedDay;
          const dayNumber = new Date(cell.dayStart).getDate();
          return (
            <Pressable
              key={cell.key}
              onPress={() => onSelectDay(cell.dayStart!)}
              style={{
                width: "14.28%",
                aspectRatio: 1,
                padding: 4,
              }}
            >
              <View
                style={{
                  flex: 1,
                  borderRadius: 10,
                  alignItems: "center",
                  justifyContent: "center",
                  backgroundColor: selected ? HERCOM_COLORS.primary : "#F3F4F6",
                }}
              >
                <Text
                  style={{
                    fontFamily: POPPINS.semibold,
                    fontSize: 15,
                    color: selected ? HERCOM_COLORS.white : HERCOM_COLORS.text,
                  }}
                >
                  {dayNumber}
                </Text>
              </View>
            </Pressable>
          );
        })}
      </View>
      <Text
        style={{
          marginTop: 8,
          fontFamily: POPPINS.regular,
          fontSize: 12,
          color: HERCOM_COLORS.textMuted,
          textAlign: "center",
        }}
      >
        Puedes programar hasta 3 días hacia adelante.
      </Text>
    </View>
  );
}

function PickerModal({
  visible,
  title,
  onClose,
  children,
}: {
  visible: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable
        onPress={onClose}
        style={{
          flex: 1,
          backgroundColor: "rgba(17, 24, 39, 0.5)",
          justifyContent: "flex-end",
        }}
      >
        <Pressable
          onPress={(event) => event.stopPropagation()}
          style={{
            backgroundColor: "#FFFFFF",
            borderTopLeftRadius: 20,
            borderTopRightRadius: 20,
            paddingTop: 16,
            paddingBottom: 24,
            maxHeight: "70%",
          }}
        >
          <Text
            style={{
              fontFamily: POPPINS.semibold,
              fontSize: 17,
              color: HERCOM_COLORS.text,
              textAlign: "center",
              marginBottom: 8,
            }}
          >
            {title}
          </Text>
          <ScrollView keyboardShouldPersistTaps="handled">{children}</ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

function PickerRow({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={{
        paddingHorizontal: 20,
        paddingVertical: 14,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        backgroundColor: selected ? HERCOM_COLORS.primarySoft : "transparent",
      }}
    >
      <Text
        style={{
          fontFamily: selected ? POPPINS.semibold : POPPINS.medium,
          fontSize: 16,
          color: selected ? HERCOM_COLORS.primary : HERCOM_COLORS.text,
        }}
      >
        {label}
      </Text>
      {selected ? (
        <Text
          style={{
            fontFamily: POPPINS.semibold,
            fontSize: 14,
            color: HERCOM_COLORS.primary,
          }}
        >
          ✓
        </Text>
      ) : null}
    </Pressable>
  );
}