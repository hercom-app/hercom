import { Text, TouchableOpacity, View } from "react-native";
import { HERCOM_COLORS, POPPINS } from "../constants/theme";
import { useAppTheme } from "../contexts/ThemeContext";
import { TRIP_PAYMENT_OPTIONS, type TripPaymentMethod } from "../lib/tripPaymentMethods";
import { EfectivoMark, PlinMark, TransferenciaMark, YapeMark } from "./AdvanceMethodMark";

type TripPaymentMethodPickerProps = {
  value: TripPaymentMethod | null;
  onChange?: (method: TripPaymentMethod) => void;
  /** Solo muestra el medio elegido (post-confirmación). */
  locked?: boolean;
  label?: string;
  /** Medios que no aplican. El anticipo no admite efectivo. */
  exclude?: TripPaymentMethod[];
  /**
   * Muestra marcas visuales (Yape morado, Plin, TRANSFERENCIA y, si aplica, Efectivo).
   * Anticipo del cliente y saldo del chofer usan el mismo aspecto.
   */
  advance?: boolean;
};

export function TripPaymentMethodPicker({
  value,
  onChange,
  locked = false,
  label,
  exclude = [],
  advance = false,
}: TripPaymentMethodPickerProps) {
  const { colors } = useAppTheme();
  const allowed = TRIP_PAYMENT_OPTIONS.filter((item) => !exclude.includes(item.value));
  const options =
    locked && value !== null
      ? allowed.filter((item) => item.value === value)
      : allowed;

  return (
    <View style={{ gap: 8 }}>
      {label !== undefined && label !== "" && (
        <Text style={{ fontFamily: POPPINS.semibold, fontSize: 15, color: colors.textStrong }}>
          {label}
        </Text>
      )}
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        {options.map((option) => {
          const selected = value === option.value;
          const markColor = selected ? HERCOM_COLORS.primary : colors.textStrong;
          return (
            <TouchableOpacity
              key={option.value}
              disabled={locked || onChange === undefined}
              onPress={() => onChange?.(option.value)}
              activeOpacity={locked ? 1 : 0.85}
              accessibilityRole="radio"
              accessibilityLabel={
                option.value === "card" && advance ? "TRANSFERENCIA" : option.label
              }
              accessibilityState={{ selected, disabled: locked }}
              style={{
                minHeight: 48,
                paddingHorizontal: advance ? 12 : 16,
                paddingVertical: advance ? 6 : 10,
                borderRadius: 999,
                borderWidth: 1.5,
                borderColor: selected ? HERCOM_COLORS.primary : HERCOM_COLORS.border,
                backgroundColor: advance
                  ? HERCOM_COLORS.white
                  : selected
                    ? HERCOM_COLORS.primarySoft
                    : colors.surfaceSunken,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              {advance && option.value === "yape" ? (
                <YapeMark />
              ) : advance && option.value === "plin" ? (
                <PlinMark />
              ) : advance && option.value === "card" ? (
                <TransferenciaMark color={markColor} />
              ) : advance && option.value === "cash" ? (
                <EfectivoMark color={markColor} />
              ) : (
                <Text
                  style={{
                    fontFamily: POPPINS.semibold,
                    fontSize: 15,
                    color: selected ? HERCOM_COLORS.primary : colors.textStrong,
                  }}
                >
                  {locked && selected ? `✓ ${option.label}` : option.label}
                </Text>
              )}
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}