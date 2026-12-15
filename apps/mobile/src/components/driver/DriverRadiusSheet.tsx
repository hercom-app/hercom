import { useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, Modal, PanResponder, Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useMutation, useQuery } from "convex/react";
import { api } from "@proyecto/backend";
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
            backgroundColor: "#E6E8EC",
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
      <View style={{ flexDirection: "row", marginTop: 2 }}>
        {stops.map((km) => {
          const selected = km === value;
          return (
            <Text
              key={km}
              onPress={() => onChange(km)}
              style={{
                flex: 1,
                textAlign: "center",
                fontFamily: selected ? POPPINS.bold : POPPINS.medium,
                fontSize: 14,
                color: selected ? HERCOM_COLORS.primary : "#5E6066",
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
  const insets = useSafeAreaInsets();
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
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable
        onPress={onClose}
        style={{ flex: 1, justifyContent: "flex-end", backgroundColor: "rgba(15, 23, 42, 0.45)" }}
      >
        <Pressable
          onPress={(event) => event.stopPropagation()}
          style={{
            backgroundColor: HERCOM_COLORS.canvas,
            borderTopLeftRadius: 28,
            borderTopRightRadius: 28,
            paddingTop: 10,
            paddingHorizontal: 20,
            paddingBottom: Math.max(insets.bottom, 16),
          }}
        >
          <View
            style={{
              alignSelf: "center",
              width: 40,
              height: 4,
              borderRadius: 2,
              backgroundColor: "#D5D8DE",
              marginBottom: 16,
            }}
          />
          <Text
            style={{
              fontFamily: POPPINS.bold,
              fontSize: 22,
              lineHeight: 28,
              color: HERCOM_COLORS.text,
            }}
          >
            ¿Hasta dónde buscamos?
          </Text>
          {radius === undefined ? (
            <ActivityIndicator color={HERCOM_COLORS.primary} style={{ marginVertical: 28 }} />
          ) : (
            <View>
              <Text
                style={{
                  marginTop: 6,
                  fontFamily: POPPINS.regular,
                  fontSize: 15,
                  lineHeight: 21,
                  color: HERCOM_COLORS.textMuted,
                }}
              >
                Mueve la bolita y te mostramos pedidos dentro de esa distancia. Cuando te quede bien, toca Aceptar.
              </Text>
              <Text
                style={{
                  marginTop: 16,
                  fontFamily: POPPINS.bold,
                  fontSize: 40,
                  lineHeight: 46,
                  color: HERCOM_COLORS.text,
                  textAlign: "center",
                  ...TABULAR,
                }}
              >
                {`${value} km`}
              </Text>
              <View style={{ marginTop: 4, marginBottom: 20 }}>
                <RadiusBall value={value} onChange={setDraft} />
              </View>
              {error !== null && (
                <Text
                  style={{
                    marginBottom: 10,
                    fontFamily: POPPINS.medium,
                    fontSize: 14,
                    lineHeight: 18,
                    color: HERCOM_COLORS.danger,
                  }}
                >
                  {error}
                </Text>
              )}
              <Pressable
                onPress={() => void handleAccept()}
                disabled={saving}
                accessibilityRole="button"
                style={{
                  height: 56,
                  borderRadius: 16,
                  backgroundColor: HERCOM_COLORS.primary,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                {saving ? (
                  <ActivityIndicator color={HERCOM_COLORS.white} />
                ) : (
                  <Text style={{ fontFamily: POPPINS.bold, fontSize: 17, color: HERCOM_COLORS.white }}>
                    Aceptar
                  </Text>
                )}
              </Pressable>
            </View>
          )}
        </Pressable>
      </Pressable>
    </Modal>
  );
}
