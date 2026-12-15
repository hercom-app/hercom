import { Text, TouchableOpacity, View } from "react-native";
import { HERCOM_COLORS, POPPINS } from "../constants/theme";
import { useAppTheme } from "../contexts/ThemeContext";
import { TRIP_PAYMENT_OPTIONS, type TripPaymentMethod } from "../lib/tripPaymentMethods";

type TripPaymentMethodPickerProps = {
  value: TripPaymentMethod | null;
  onChange?: (method: TripPaymentMethod) => void;
  /** Solo muestra el medio elegido (post-confirmación). */
  locked?: boolean;
  label?: string;
  /** Medios que no aplican. El anticipo no admite efectivo. */
  exclude?: TripPaymentMethod[];
};

export function TripPaymentMethodPicker({
  value,
  onChange,
  locked = false,
  label,
  exclude = [],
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
          return (
            <TouchableOpacity
              key={option.value}
              disabled={locked || onChange === undefined}
              onPress={() => onChange?.(option.value)}
              activeOpacity={locked ? 1 : 0.85}
              accessibilityRole="radio"
              accessibilityState={{ selected, disabled: locked }}
              style={{
                paddingHorizontal: 16,
                paddingVertical: 10,
                borderRadius: 999,
                borderWidth: 1.5,
                borderColor: selected ? HERCOM_COLORS.primaryDark : HERCOM_COLORS.border,
                backgroundColor: selected ? HERCOM_COLORS.primaryDark : colors.surfaceSunken,
              }}
            >
              <Text
                style={{
                  fontFamily: POPPINS.semibold,
                  fontSize: 15,
                  color: selected ? HERCOM_COLORS.white : colors.textStrong,
                }}
              >
                {locked && selected ? `✓ ${option.label}` : option.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}