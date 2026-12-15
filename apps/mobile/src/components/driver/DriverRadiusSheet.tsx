import { useEffect, useState } from "react";
import { ActivityIndicator, Text, TouchableOpacity, View } from "react-native";
import { useMutation, useQuery } from "convex/react";
import { api } from "@proyecto/backend";
import { DriverSheet } from "./DriverSheet";
import { MobilityCtaButton } from "../MobilityCtaButton";
import { useAppTheme } from "../../contexts/ThemeContext";
import { convexErrorMessage } from "../../lib/convexErrorMessage";
import { HERCOM_COLORS, POPPINS } from "../../constants/theme";

const FALLBACK_OPTIONS_KM = [5, 10, 15, 20];

type DriverRadiusSheetProps = {
  visible: boolean;
  onClose: () => void;
};

function nearestOption(km: number, options: number[]): number {
  const first = options[0];
  if (first === undefined) {
    return km;
  }
  return options.reduce(
    (best, option) => (Math.abs(option - km) < Math.abs(best - km) ? option : best),
    first,
  );
}

/** Configuración del radio de búsqueda de solicitudes (tuerca en Servicio). */
export function DriverRadiusSheet({ visible, onClose }: DriverRadiusSheetProps) {
  const { colors } = useAppTheme();
  const radius = useQuery(api.drivers.getMyOfferRadius, visible ? {} : "skip");
  const setMyOfferRadius = useMutation(api.drivers.setMyOfferRadius);
  const [draft, setDraft] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const maxKm = radius?.marketMaxKm ?? 20;
  const options =
    radius?.optionsKm !== undefined && radius.optionsKm.length > 0
      ? radius.optionsKm
      : FALLBACK_OPTIONS_KM.filter((km) => km <= maxKm);

  useEffect(() => {
    if (!visible || radius === undefined || options.length === 0) {
      return;
    }
    setDraft(nearestOption(radius.radiusKm, options));
    setError(null);
  }, [visible, radius?.radiusKm, options.join(",")]);

  const value = draft ?? (options.length > 0 ? nearestOption(radius?.radiusKm ?? maxKm, options) : null);

  async function handleSave() {
    if (value === null) {
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await setMyOfferRadius({ radiusKm: value });
      onClose();
    } catch (saveError) {
      setError(convexErrorMessage(saveError, "No se pudo guardar el radio."));
    } finally {
      setSaving(false);
    }
  }

  return (
    <DriverSheet
      visible={visible}
      title="Radio de búsqueda"
      onClose={onClose}
      footer={
        radius === undefined ? undefined : (
          <MobilityCtaButton
            label="Guardar"
            onPress={() => void handleSave()}
            loading={saving}
            disabled={value === null}
          />
        )
      }
    >
      {radius === undefined ? (
        <ActivityIndicator color={colors.accent} style={{ marginVertical: 32 }} />
      ) : (
        <View>
          <Text
            style={{
              fontFamily: POPPINS.regular,
              fontSize: 15,
              lineHeight: 21,
              color: colors.steel,
              marginBottom: 16,
            }}
          >
            Recibirás solicitudes cuyo punto de recojo esté dentro de esta distancia.
          </Text>

          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
            {options.map((km) => {
              const selected = km === value;
              return (
                <TouchableOpacity
                  key={km}
                  onPress={() => setDraft(km)}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  style={{
                    flexGrow: 1,
                    flexBasis: "46%",
                    minHeight: 56,
                    borderRadius: 16,
                    alignItems: "center",
                    justifyContent: "center",
                    backgroundColor: selected ? HERCOM_COLORS.primary : colors.surfaceSunken,
                  }}
                >
                  <Text
                    style={{
                      fontFamily: POPPINS.bold,
                      fontSize: 18,
                      color: selected ? HERCOM_COLORS.white : colors.textStrong,
                    }}
                  >
                    {`${km} km`}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {error !== null && (
            <Text
              style={{
                marginTop: 12,
                fontFamily: POPPINS.medium,
                fontSize: 14,
                color: colors.danger,
              }}
            >
              {error}
            </Text>
          )}
        </View>
      )}
    </DriverSheet>
  );
}
