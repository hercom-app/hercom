import { useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, PanResponder, Text, View } from "react-native";
import { useMutation, useQuery } from "convex/react";
import { api } from "@proyecto/backend";
import { DriverSheet } from "./DriverSheet";
import { MobilityCtaButton } from "../MobilityCtaButton";
import { useAppTheme } from "../../contexts/ThemeContext";
import { convexErrorMessage } from "../../lib/convexErrorMessage";
import { radiusKmFromTrack, RADIUS_STOPS_KM, snapRadiusKm } from "../../lib/radiusStops";
import { HERCOM_COLORS, POPPINS, TABULAR } from "../../constants/theme";

const THUMB = 36;

type DriverRadiusSheetProps = {
  visible: boolean;
  onClose: () => void;
};

function RadiusBall({
  value,
  onChange,
}: {
  value: number;
  onChange: (km: number) => void;
}) {
  const { colors } = useAppTheme();
  const widthRef = useRef(0);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  const stops = RADIUS_STOPS_KM;
  const index = Math.max(0, stops.indexOf(value as (typeof stops)[number]));
  const [trackWidth, setTrackWidth] = useState(0);
  const travel = Math.max(0, trackWidth - THUMB);
  const thumbLeft = stops.length <= 1 ? 0 : (index / (stops.length - 1)) * travel;

  const pan = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderTerminationRequest: () => false,
        onPanResponderGrant: (event) => {
          onChangeRef.current(radiusKmFromTrack(event.nativeEvent.locationX, widthRef.current));
        },
        onPanResponderMove: (event) => {
          onChangeRef.current(radiusKmFromTrack(event.nativeEvent.locationX, widthRef.current));
        },
      }),
    [],
  );

  return (
    <View>
      <View
        {...pan.panHandlers}
        onLayout={(event) => {
          const width = event.nativeEvent.layout.width;
          widthRef.current = width;
          setTrackWidth(width);
        }}
        style={{ height: 56, justifyContent: "center" }}
      >
        <View
          style={{
            height: 8,
            borderRadius: 4,
            backgroundColor: colors.surfaceSunken,
            marginHorizontal: THUMB / 2,
          }}
        >
          <View
            style={{
              width: thumbLeft,
              height: 8,
              borderRadius: 4,
              backgroundColor: HERCOM_COLORS.primary,
            }}
          />
        </View>
        <View
          pointerEvents="none"
          style={{
            position: "absolute",
            left: thumbLeft,
            top: (56 - THUMB) / 2,
            width: THUMB,
            height: THUMB,
            borderRadius: THUMB / 2,
            backgroundColor: HERCOM_COLORS.white,
            borderWidth: 4,
            borderColor: HERCOM_COLORS.primary,
            elevation: 4,
            shadowColor: "#0F172A",
            shadowOpacity: 0.2,
            shadowRadius: 6,
            shadowOffset: { width: 0, height: 2 },
          }}
        />
      </View>
      <View style={{ flexDirection: "row", justifyContent: "space-between", marginTop: 4 }}>
        {stops.map((km) => {
          const selected = km === value;
          return (
            <Text
              key={km}
              onPress={() => onChange(km)}
              style={{
                fontFamily: selected ? POPPINS.bold : POPPINS.medium,
                fontSize: 15,
                color: selected ? HERCOM_COLORS.primary : colors.steel,
              }}
            >
              {`${km} km`}
            </Text>
          );
        })}
      </View>
    </View>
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
  const seeded = useRef(false);

  useEffect(() => {
    if (!visible) {
      seeded.current = false;
      setDraft(null);
      setError(null);
      return;
    }
    if (radius === undefined || seeded.current) {
      return;
    }
    seeded.current = true;
    setDraft(snapRadiusKm(radius.radiusKm));
  }, [visible, radius]);

  const value = draft ?? snapRadiusKm(radius?.radiusKm ?? 20);

  async function handleAccept() {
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
    <DriverSheet visible={visible} title="Radio de búsqueda" onClose={onClose}>
      {radius === undefined ? (
        <ActivityIndicator color={HERCOM_COLORS.primary} style={{ marginVertical: 32 }} />
      ) : (
        <View>
          <Text
            style={{
              fontFamily: POPPINS.regular,
              fontSize: 15,
              lineHeight: 21,
              color: colors.steel,
              marginBottom: 8,
            }}
          >
            Arrastra la bolita y toca Aceptar para guardar la distancia.
          </Text>
          <Text
            style={{
              fontFamily: POPPINS.bold,
              fontSize: 40,
              color: colors.textStrong,
              textAlign: "center",
              marginBottom: 8,
              ...TABULAR,
            }}
          >
            {`${value} km`}
          </Text>
          <RadiusBall value={value} onChange={setDraft} />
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
          <MobilityCtaButton
            label="Aceptar"
            onPress={() => void handleAccept()}
            loading={saving}
            style={{ marginTop: 24 }}
          />
        </View>
      )}
    </DriverSheet>
  );
}
