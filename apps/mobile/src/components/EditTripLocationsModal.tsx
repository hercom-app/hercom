import { useEffect, useState } from "react";
import { Modal, Pressable, Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AddressAutocomplete } from "./AddressAutocomplete";
import { PinPickerScreen } from "./request/PinPickerScreen";
import { MapGlyph } from "./request/RouteIcons";
import {
  placeIsInsideOperation,
  type SelectedPlace,
} from "../lib/googlePlaces";
import type { PickupLocationResult } from "../lib/pickupLocation";
import { HERCOM_COLORS, MOBILITY, POPPINS } from "../constants/theme";

type LocationValue = {
  address: string;
  lat: number;
  lng: number;
  department?: string;
  province?: string;
  district?: string;
};

type EditTripLocationsModalProps = {
  visible: boolean;
  origin: LocationValue;
  destination: LocationValue;
  userLocation: { lat: number; lng: number } | null;
  saving: boolean;
  error: string | null;
  onClose: () => void;
  onSave: (next: {
    origin?: LocationValue;
    destination?: LocationValue;
  }) => void;
};

function placeToLocation(place: SelectedPlace): LocationValue {
  return {
    address: place.address,
    lat: place.lat,
    lng: place.lng,
    ...(place.department !== undefined ? { department: place.department } : {}),
    ...(place.province !== undefined ? { province: place.province } : {}),
    ...(place.district !== undefined ? { district: place.district } : {}),
  };
}

function pinToPlace(result: PickupLocationResult): SelectedPlace {
  return {
    placeId: "",
    address: result.address,
    lat: result.lat,
    lng: result.lng,
    department: result.department,
    ...(result.province !== undefined ? { province: result.province } : {}),
    ...(result.district !== undefined ? { district: result.district } : {}),
  };
}

function placeReady(place: SelectedPlace | null): boolean {
  return place !== null && placeIsInsideOperation(place);
}

export function EditTripLocationsModal({
  visible,
  origin,
  destination,
  userLocation,
  saving,
  error,
  onClose,
  onSave,
}: EditTripLocationsModalProps) {
  const insets = useSafeAreaInsets();
  const [originText, setOriginText] = useState(origin.address);
  const [originPlace, setOriginPlace] = useState<SelectedPlace | null>(null);
  const [destText, setDestText] = useState(destination.address);
  const [destPlace, setDestPlace] = useState<SelectedPlace | null>(null);
  const [pinField, setPinField] = useState<null | "origin" | "destination">(null);

  useEffect(() => {
    if (!visible) return;
    setOriginText(origin.address);
    setOriginPlace(null);
    setDestText(destination.address);
    setDestPlace(null);
    setPinField(null);
  }, [visible, origin.address, destination.address]);

  const region = {
    department: origin.department ?? "",
    ...(origin.province !== undefined ? { province: origin.province } : {}),
    ...(origin.district !== undefined ? { district: origin.district } : {}),
  };

  function handleSave() {
    const nextOrigin =
      originPlace !== null && placeReady(originPlace)
        ? placeToLocation(originPlace)
        : undefined;
    const nextDestination =
      destPlace !== null && placeReady(destPlace)
        ? placeToLocation(destPlace)
        : undefined;
    if (nextOrigin === undefined && nextDestination === undefined) {
      return;
    }
    onSave({
      ...(nextOrigin !== undefined ? { origin: nextOrigin } : {}),
      ...(nextDestination !== undefined ? { destination: nextDestination } : {}),
    });
  }

  const canSave =
    !saving && (placeReady(originPlace) || placeReady(destPlace));

  const pinCenter =
    pinField === "origin"
      ? { lat: origin.lat, lng: origin.lng }
      : pinField === "destination"
        ? { lat: destination.lat, lng: destination.lng }
        : { lat: origin.lat, lng: origin.lng };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      onRequestClose={() => {
        if (pinField !== null) {
          setPinField(null);
          return;
        }
        onClose();
      }}
    >
      {pinField !== null ? (
        <PinPickerScreen
          initialCenter={pinCenter}
          point={pinField}
          userLocation={userLocation}
          showsUserLocation={false}
          onCancel={() => setPinField(null)}
          onConfirm={(result) => {
            const place = pinToPlace(result);
            if (pinField === "origin") {
              setOriginText(place.address);
              setOriginPlace(place);
            } else {
              setDestText(place.address);
              setDestPlace(place);
            }
            setPinField(null);
          }}
        />
      ) : (
        <View
          style={{
            flex: 1,
            backgroundColor: HERCOM_COLORS.surface,
            paddingTop: insets.top + 8,
            paddingBottom: insets.bottom + 16,
            paddingHorizontal: 16,
          }}
        >
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              minHeight: 44,
            }}
          >
            <TouchableOpacity
              onPress={onClose}
              accessibilityRole="button"
              accessibilityLabel="Volver"
              style={{
                width: 44,
                height: 44,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Ionicons name="chevron-back" size={26} color={HERCOM_COLORS.text} />
            </TouchableOpacity>
            <Text
              style={{
                flex: 1,
                textAlign: "center",
                fontFamily: POPPINS.bold,
                fontSize: 18,
                color: HERCOM_COLORS.text,
                marginRight: 44,
              }}
            >
              Editar ruta
            </Text>
          </View>

          <Text
            style={{
              marginTop: 8,
              marginBottom: 16,
              fontFamily: POPPINS.regular,
              fontSize: 14,
              lineHeight: 20,
              color: HERCOM_COLORS.textMuted,
            }}
          >
            Puedes cambiar partida o destino solo antes de enviar el anticipo.
          </Text>

          <Text
            style={{
              marginBottom: 8,
              fontFamily: POPPINS.semibold,
              fontSize: 13,
              color: HERCOM_COLORS.textMuted,
            }}
          >
            Punto de partida
          </Text>
          <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 8 }}>
            <View style={{ flex: 1 }}>
              <AddressAutocomplete
                value={originText}
                onChangeText={(value) => {
                  setOriginText(value);
                  setOriginPlace(null);
                }}
                onPlaceSelected={(place) => {
                  setOriginText(place.address);
                  setOriginPlace(place);
                }}
                placeholder="Nueva partida"
                region={region}
              />
            </View>
            <Pressable
              onPress={() => setPinField("origin")}
              accessibilityRole="button"
              accessibilityLabel="Elegir en el mapa"
              hitSlop={6}
              style={{
                width: 44,
                height: 44,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <MapGlyph size={22} />
            </Pressable>
          </View>

          <Text
            style={{
              marginTop: 16,
              marginBottom: 8,
              fontFamily: POPPINS.semibold,
              fontSize: 13,
              color: HERCOM_COLORS.textMuted,
            }}
          >
            Destino
          </Text>
          <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 8 }}>
            <View style={{ flex: 1 }}>
              <AddressAutocomplete
                value={destText}
                onChangeText={(value) => {
                  setDestText(value);
                  setDestPlace(null);
                }}
                onPlaceSelected={(place) => {
                  setDestText(place.address);
                  setDestPlace(place);
                }}
                placeholder="Nuevo destino"
                region={region}
                regionMatchMode="destination"
                pickupRegion={region}
              />
            </View>
            <Pressable
              onPress={() => setPinField("destination")}
              accessibilityRole="button"
              accessibilityLabel="Elegir en el mapa"
              hitSlop={6}
              style={{
                width: 44,
                height: 44,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <MapGlyph size={22} />
            </Pressable>
          </View>

          {error !== null && (
            <Text
              style={{
                marginTop: 12,
                fontFamily: POPPINS.medium,
                fontSize: 13,
                color: HERCOM_COLORS.danger,
              }}
            >
              {error}
            </Text>
          )}

          <View style={{ flex: 1 }} />

          <TouchableOpacity
            onPress={handleSave}
            disabled={!canSave}
            activeOpacity={0.85}
            accessibilityRole="button"
            accessibilityLabel="Guardar cambios"
            style={{
              height: 52,
              borderRadius: MOBILITY.radius.control,
              backgroundColor: HERCOM_COLORS.primary,
              alignItems: "center",
              justifyContent: "center",
              opacity: canSave ? 1 : 0.45,
            }}
          >
            <Text
              style={{
                fontFamily: POPPINS.bold,
                fontSize: 16,
                color: HERCOM_COLORS.white,
              }}
            >
              {saving ? "Guardando..." : "Guardar cambios"}
            </Text>
          </TouchableOpacity>
        </View>
      )}
    </Modal>
  );
}
