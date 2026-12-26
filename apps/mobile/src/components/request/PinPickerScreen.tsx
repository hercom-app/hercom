import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Platform,
  Pressable,
  Text,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import MapView, { PROVIDER_GOOGLE, type Region } from "react-native-maps";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Locate } from "lucide-react-native";
import { OUTSIDE_OPERATION_MESSAGE } from "@proyecto/backend/limaZones";
import { HERCOM_COLORS, MOBILITY, POPPINS } from "../../constants/theme";
import { placeIsInsideOperation } from "../../lib/googlePlaces";
import {
  reverseGeocodePoint,
  type PickupLocationResult,
} from "../../lib/pickupLocation";
import { AppIcon } from "../icons/AppIcon";
import { FloatingCircleButton } from "../mobility/FloatingCircleButton";
import { UserLocationDot } from "./UserLocationDot";
import { PinGlyph } from "./RouteIcons";

type PinPickerScreenProps = {
  initialCenter: { lat: number; lng: number };
  /** Recojo en verde, destino en azul. */
  point: "origin" | "destination";
  userLocation: { lat: number; lng: number } | null;
  showsUserLocation: boolean;
  onCancel: () => void;
  onConfirm: (result: PickupLocationResult) => void;
};

const PIN_DELTA = 0.012;

/** Mapa a pantalla completa: el punto fijo queda al centro y el mapa se mueve con el dedo. */
export function PinPickerScreen({
  initialCenter,
  point,
  userLocation,
  showsUserLocation,
  onCancel,
  onConfirm,
}: PinPickerScreenProps) {
  const insets = useSafeAreaInsets();
  const mapRef = useRef<MapView>(null);
  const requestRef = useRef(0);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [draft, setDraft] = useState<PickupLocationResult | null>(null);
  const [resolving, setResolving] = useState(true);
  const [pinError, setPinError] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (debounceRef.current !== null) {
        clearTimeout(debounceRef.current);
      }
    };
  }, []);

  function resolveCenter(latitude: number, longitude: number) {
    if (debounceRef.current !== null) {
      clearTimeout(debounceRef.current);
    }
    setResolving(true);
    debounceRef.current = setTimeout(() => {
      const requestId = requestRef.current + 1;
      requestRef.current = requestId;
      void reverseGeocodePoint(latitude, longitude)
        .then((result) => {
          if (requestRef.current !== requestId) {
            return;
          }
          setDraft(result);
          setPinError(
            placeIsInsideOperation(result) ? null : OUTSIDE_OPERATION_MESSAGE,
          );
        })
        .catch(() => {
          if (requestRef.current !== requestId) {
            return;
          }
          setDraft(null);
          setPinError("Mueve el mapa hasta una dirección reconocible.");
        })
        .finally(() => {
          if (requestRef.current === requestId) {
            setResolving(false);
          }
        });
    }, 380);
  }

  function handleRegionChange(region: Region) {
    resolveCenter(region.latitude, region.longitude);
  }

  const pinColor =
    point === "origin" ? HERCOM_COLORS.success : HERCOM_COLORS.primary;
  const pinInsideOperation = draft !== null && placeIsInsideOperation(draft);
  const canConfirm = pinInsideOperation && !resolving;

  function recenterOnUser() {
    if (userLocation === null) {
      return;
    }
    mapRef.current?.animateToRegion(
      {
        latitude: userLocation.lat,
        longitude: userLocation.lng,
        latitudeDelta: PIN_DELTA,
        longitudeDelta: PIN_DELTA,
      },
      400,
    );
  }

  const label =
    draft !== null
      ? draft.address.split(",")[0]?.trim() || draft.address
      : resolving
        ? "Buscando dirección…"
        : "Mueve el mapa";

  return (
    <View className="flex-1" style={{ backgroundColor: HERCOM_COLORS.mapFallback }}>
      <MapView
        ref={mapRef}
        style={{ flex: 1 }}
        provider={Platform.OS === "android" ? PROVIDER_GOOGLE : undefined}
        initialRegion={{
          latitude: initialCenter.lat,
          longitude: initialCenter.lng,
          latitudeDelta: PIN_DELTA,
          longitudeDelta: PIN_DELTA,
        }}
        showsUserLocation={showsUserLocation}
        showsMyLocationButton={false}
        rotateEnabled={false}
        pitchEnabled={false}
        onRegionChangeComplete={handleRegionChange}
      >
        {userLocation !== null ? (
          <UserLocationDot latitude={userLocation.lat} longitude={userLocation.lng} />
        ) : null}
      </MapView>

      <View
        pointerEvents="none"
        style={{
          position: "absolute",
          top: "50%",
          left: 16,
          right: 16,
          height: 0,
          alignItems: "center",
        }}
      >
        <View
          style={{
            position: "absolute",
            bottom: -23,
            alignItems: "center",
            maxWidth: "92%",
          }}
        >
          <View
            style={{
              backgroundColor: HERCOM_COLORS.surface,
              borderRadius: MOBILITY.radius.control,
              borderWidth: 1,
              borderColor: HERCOM_COLORS.border,
              paddingHorizontal: 14,
              paddingVertical: 10,
              marginBottom: 8,
              maxWidth: 280,
            }}
          >
            <Text
              numberOfLines={2}
              style={{
                fontFamily: POPPINS.semibold,
                fontSize: 14,
                lineHeight: 18,
                color: HERCOM_COLORS.text,
                textAlign: "center",
              }}
            >
              {label}
            </Text>
          </View>
          <View
            style={{
              width: 46,
              height: 46,
              borderRadius: 23,
              backgroundColor: pinColor,
              alignItems: "center",
              justifyContent: "center",
              borderWidth: 3,
              borderColor: HERCOM_COLORS.white,
            }}
          >
            <PinGlyph size={22} color={HERCOM_COLORS.white} />
          </View>
        </View>
      </View>

      <View
        style={{
          position: "absolute",
          top: insets.top + 10,
          left: 16,
        }}
      >
        <FloatingCircleButton accessibilityLabel="Volver" onPress={onCancel}>
          <Ionicons name="chevron-back" size={26} color={HERCOM_COLORS.text} />
        </FloatingCircleButton>
      </View>

      {userLocation !== null ? (
        <View
          style={{
            position: "absolute",
            right: 16,
            bottom: insets.bottom + 88,
          }}
        >
          <FloatingCircleButton
            accessibilityLabel="Volver a mi ubicación"
            onPress={recenterOnUser}
          >
            <AppIcon icon={Locate} size={22} color={HERCOM_COLORS.text} />
          </FloatingCircleButton>
        </View>
      ) : null}

      <View
        style={{
          position: "absolute",
          left: 16,
          right: 16,
          bottom: insets.bottom + 16,
        }}
      >
        {pinError !== null && !resolving && (
          <Text
            style={{
              marginBottom: 8,
              textAlign: "center",
              fontFamily: POPPINS.medium,
              fontSize: 13,
              color: HERCOM_COLORS.danger,
            }}
          >
            {pinError}
          </Text>
        )}
        <Pressable
          onPress={() => {
            if (draft !== null && placeIsInsideOperation(draft)) {
              onConfirm(draft);
            }
          }}
          disabled={!canConfirm}
          style={{
            height: 56,
            borderRadius: 16,
            backgroundColor: HERCOM_COLORS.primary,
            alignItems: "center",
            justifyContent: "center",
            opacity: canConfirm ? 1 : 0.55,
          }}
        >
          {resolving ? (
            <ActivityIndicator color={HERCOM_COLORS.white} />
          ) : (
            <Text
              style={{
                fontFamily: POPPINS.bold,
                fontSize: 18,
                color: HERCOM_COLORS.white,
              }}
            >
              Hecho
            </Text>
          )}
        </Pressable>
      </View>
    </View>
  );
}
