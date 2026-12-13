import { useMemo, useState, type ReactNode } from "react";
import {
  Modal,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import {
  pickupSlotsForDay,
  selectableServiceDays,
} from "../../lib/scheduledPickup";
import { HERCOM_COLORS, POPPINS } from "../../constants/theme";
import { ClockGlyph } from "./RouteIcons";

const DAY_MS = 24 * 60 * 60 * 1000;

type ServiceSchedulePickerProps = {
  day: number | null;
  time: number | null;
  onChangeDay: (dayStart: number) => void;
  onChangeTime: (timestamp: number) => void;
  disabled?: boolean;
  /** Aviso de tarifa según el horario elegido (p. ej. franja nocturna). */
  rateHint?: { text: string; night: boolean } | null;
};

function ScheduleNotice({ children }: { children: string }) {
  return (
    <View
      style={{
        marginTop: 10,
        backgroundColor: HERCOM_COLORS.primarySoft,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: "#BFDBFE",
        paddingHorizontal: 12,
        paddingVertical: 10,
      }}
    >
      <Text
        style={{
          fontFamily: POPPINS.semibold,
          fontSize: 13,
          lineHeight: 18,
          color: HERCOM_COLORS.primary,
        }}
      >
        {children}
      </Text>
    </View>
  );
}

function startOfLocalDay(timestamp: number): number {
  const date = new Date(timestamp);
  date.setHours(0, 0, 0, 0);
  return date.getTime();
}

function dayChoiceLabel(dayStart: number): string {
  const today = startOfLocalDay(Date.now());
  if (dayStart === today) {
    return "Hoy";
  }
  if (dayStart === today + DAY_MS) {
    return "Mañana";
  }
  return new Intl.DateTimeFormat("es-PE", {
    timeZone: "America/Lima",
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(new Date(dayStart));
}

function clockLabel(timestamp: number): string {
  return new Intl.DateTimeFormat("es-PE", {
    timeZone: "America/Lima",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(timestamp));
}

/** Fecha y hora vacías hasta que el cliente elige cada una. */
export function ServiceSchedulePicker({
  day,
  time,
  onChangeDay,
  onChangeTime,
  disabled = false,
  rateHint = null,
}: ServiceSchedulePickerProps) {
  const [dayOpen, setDayOpen] = useState(false);
  const [timeOpen, setTimeOpen] = useState(false);

  const days = useMemo(() => selectableServiceDays(), [dayOpen]);
  const slots = useMemo(
    () => (day === null ? [] : pickupSlotsForDay(day)),
    [day, timeOpen],
  );
  const summary =
    day === null
      ? "Elige la fecha y la hora"
      : time === null
        ? dayChoiceLabel(day)
        : `${dayChoiceLabel(day)}, ${clockLabel(time)}`;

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
              Fecha y hora
            </Text>
            <Text
              style={{
                marginTop: 2,
                fontFamily: day !== null && time !== null ? POPPINS.semibold : POPPINS.medium,
                fontSize: 16,
                color: day !== null && time !== null ? HERCOM_COLORS.text : HERCOM_COLORS.textMuted,
              }}
            >
              {summary}
            </Text>
          </View>
        </View>

        <Pressable
          disabled={disabled}
          onPress={() => setDayOpen(true)}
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
                fontFamily: day === null ? POPPINS.medium : POPPINS.semibold,
                fontSize: 15,
                color: day === null ? HERCOM_COLORS.textMuted : HERCOM_COLORS.text,
              }}
            >
              {day === null ? "Sin elegir" : dayChoiceLabel(day)}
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
          disabled={disabled || day === null}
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
            opacity: day === null ? 0.5 : 1,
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
                fontFamily: time === null ? POPPINS.medium : POPPINS.semibold,
                fontSize: 15,
                color: time === null ? HERCOM_COLORS.textMuted : HERCOM_COLORS.text,
              }}
            >
              {time === null ? "Sin elegir" : clockLabel(time)}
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

        <ScheduleNotice>
          Reserva tu servicio con anticipación. Hercom estará listo para llevarte de
          nuevo a casa.
        </ScheduleNotice>

        {rateHint !== null ? <ScheduleNotice>{rateHint.text}</ScheduleNotice> : null}
      </View>

      <PickerModal
        visible={dayOpen}
        title="Elige la fecha"
        onClose={() => setDayOpen(false)}
      >
        {days.map((dayStart) => (
          <PickerRow
            key={dayStart}
            label={dayChoiceLabel(dayStart)}
            selected={dayStart === day}
            onPress={() => {
              onChangeDay(dayStart);
              setDayOpen(false);
            }}
          />
        ))}
      </PickerModal>

      <PickerModal
        visible={timeOpen}
        title="Elige la hora"
        onClose={() => setTimeOpen(false)}
      >
        {slots.length === 0 ? (
          <Text
            style={{
              paddingHorizontal: 20,
              paddingVertical: 16,
              fontFamily: POPPINS.medium,
              fontSize: 15,
              color: HERCOM_COLORS.textMuted,
            }}
          >
            No hay horas en este día. Elige otra fecha.
          </Text>
        ) : (
          slots.map((slot) => (
            <PickerRow
              key={slot}
              label={clockLabel(slot)}
              selected={slot === time}
              onPress={() => {
                onChangeTime(slot);
                setTimeOpen(false);
              }}
            />
          ))
        )}
      </PickerModal>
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