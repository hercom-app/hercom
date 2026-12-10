import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Linking,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { HELP_CONTACTS } from "../constants/helpContacts";
import { DrawerIcon } from "./DrawerIcons";
import { HERCOM_COLORS, ICON, MOBILITY, POPPINS } from "../constants/theme";
import { FloatingCircleButton } from "./uber/FloatingCircleButton";
import {
  fetchNearbyHealthCenters,
  formatDistanceKm,
  type NearbyHealthLists,
  type NearbyHealthPlace,
} from "../lib/nearbyHealthCenters";
import { openWazeNavigation } from "../lib/wazeNavigation";
import { detectPickupLocation } from "../lib/pickupLocation";
import {
  TacticalLabel,
  TacticalStatus,
  TacticalText,
  TacticalTitle,
} from "./tactical";
import {
  MONO,
  TACTICAL_BORDER_SOFT,
  TACTICAL_COLORS,
  TACTICAL_RADIUS,
} from "../constants/theme";

type HelpFabProps = {
  /** Coordenadas de respaldo si el GPS falla (ej. origen del viaje). */
  fallbackCenter?: { lat: number; lng: number };
};

const EMPTY_LISTS: NearbyHealthLists = { hospitals: [], clinics: [] };

const ACTION_CARD = {
  borderRadius: 18,
  backgroundColor: MOBILITY.surface,
  borderWidth: 1,
  borderColor: MOBILITY.border,
} as const;

/** Las mismas acciones del escudo y de Seguridad en el menú. */
export function SecurityCenterActions({
  fallbackCenter,
  onAfterAction,
  onOpenHealth,
}: {
  fallbackCenter?: { lat: number; lng: number };
  /** Cierra el sheet del escudo antes de marcar. */
  onAfterAction?: () => void;
  /** El escudo cierra su sheet y abre la lista de centros desde afuera. */
  onOpenHealth?: () => void;
}) {
  const [healthOpen, setHealthOpen] = useState(false);

  async function dialEmergency(phone: string) {
    onAfterAction?.();
    await Linking.openURL(`tel:${phone}`);
  }

  return (
    <>
      <TouchableOpacity
        onPress={() => void dialEmergency(HELP_CONTACTS.policePhone)}
        className="mb-3 px-4 py-4"
        style={ACTION_CARD}
      >
        <TacticalLabel tone="text">Llamar a la policía</TacticalLabel>
        <TacticalText size={15} className="mt-1">
          {`Marca el ${HELP_CONTACTS.policePhone}`}
        </TacticalText>
      </TouchableOpacity>

      <TouchableOpacity
        onPress={() => void dialEmergency(HELP_CONTACTS.firefightersPhone)}
        className="mb-3 px-4 py-4"
        style={ACTION_CARD}
      >
        <TacticalLabel tone="text">Llamar a bomberos</TacticalLabel>
        <TacticalText size={15} className="mt-1">
          {`Marca el ${HELP_CONTACTS.firefightersPhone}`}
        </TacticalText>
      </TouchableOpacity>

      <TouchableOpacity
        onPress={() => void dialEmergency(HELP_CONTACTS.ambulancePhone)}
        className="mb-3 px-4 py-4"
        style={ACTION_CARD}
      >
        <TacticalLabel tone="text">Solicitar atención médica</TacticalLabel>
        <TacticalText size={15} className="mt-1">
          {`Marca el ${HELP_CONTACTS.ambulancePhone}`}
        </TacticalText>
      </TouchableOpacity>

      <TouchableOpacity
        onPress={() => {
          if (onOpenHealth !== undefined) {
            onOpenHealth();
            return;
          }
          setHealthOpen(true);
        }}
        className="px-4 py-4"
        style={{
          borderRadius: TACTICAL_RADIUS.panel,
          backgroundColor: TACTICAL_COLORS.dataBandBg,
        }}
      >
        <TacticalLabel tone="accent">Ir por atención médica</TacticalLabel>
        <TacticalText size={15} className="mt-1">
          Te llevamos al centro de salud más cercano
        </TacticalText>
      </TouchableOpacity>

      {onOpenHealth === undefined && (
        <NearbyHealthModal
          visible={healthOpen}
          onClose={() => setHealthOpen(false)}
          fallbackCenter={fallbackCenter}
        />
      )}
    </>
  );
}

/** Botón flotante derecho de ayuda + menú de emergencia. */
export function HelpFab({ fallbackCenter }: HelpFabProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [healthOpen, setHealthOpen] = useState(false);

  return (
    <>
      <FloatingCircleButton
        onPress={() => setMenuOpen(true)}
        accessibilityLabel="Centro de seguridad"
      >
        <DrawerIcon name="shield" color={HERCOM_COLORS.text} size={ICON.size.lg} />
      </FloatingCircleButton>

      <Modal
        visible={menuOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setMenuOpen(false)}
      >
        <Pressable
          className="flex-1 justify-end"
          style={{ backgroundColor: "rgba(15, 23, 42, 0.45)" }}
          onPress={() => setMenuOpen(false)}
        >
          <Pressable
            onPress={(event) => event.stopPropagation()}
            className="px-5 pb-8 pt-3"
            style={{
              backgroundColor: TACTICAL_COLORS.base,
              borderTopLeftRadius: 24,
              borderTopRightRadius: 24,
            }}
          >
            <View className="mb-5 items-center">
              <View
                className="h-1 w-10 rounded-full"
                style={{ backgroundColor: TACTICAL_BORDER_SOFT }}
              />
            </View>
            <TacticalTitle size={22}>Centro de seguridad</TacticalTitle>
            <TacticalText size={15} className="mb-5 mt-2">
              Contacta a emergencias o encuentra atención médica cerca. Para
              soporte de la app, usa Soporte en el menú.
            </TacticalText>

            <SecurityCenterActions
              onAfterAction={() => setMenuOpen(false)}
              onOpenHealth={() => {
                setMenuOpen(false);
                setHealthOpen(true);
              }}
            />

            <TouchableOpacity
              onPress={() => setMenuOpen(false)}
              accessibilityLabel="Cerrar"
              className="mt-5 items-center justify-center"
              style={{
                minHeight: 48,
                borderRadius: 14,
                backgroundColor: HERCOM_COLORS.text,
              }}
            >
              <Text
                style={{
                  fontFamily: POPPINS.semibold,
                  fontSize: 16,
                  color: "#FFFFFF",
                }}
              >
                Cerrar
              </Text>
            </TouchableOpacity>
          </Pressable>
        </Pressable>
      </Modal>

      <NearbyHealthModal
        visible={healthOpen}
        onClose={() => setHealthOpen(false)}
        fallbackCenter={fallbackCenter}
      />
    </>
  );
}

/** Hospitales y clínicas cercanas; busca al abrirse y permite iniciar la ruta. */
export function NearbyHealthModal({
  visible,
  onClose,
  fallbackCenter,
}: {
  visible: boolean;
  onClose: () => void;
  fallbackCenter?: { lat: number; lng: number };
}) {
  const [healthLoading, setHealthLoading] = useState(false);
  const [healthError, setHealthError] = useState<string | null>(null);
  const [lists, setLists] = useState<NearbyHealthLists>(EMPTY_LISTS);

  useEffect(() => {
    if (!visible) {
      return;
    }
    let cancelled = false;
    setHealthLoading(true);
    setHealthError(null);
    setLists(EMPTY_LISTS);
    void (async () => {
      try {
        let lat = fallbackCenter?.lat;
        let lng = fallbackCenter?.lng;
        try {
          const gps = await detectPickupLocation();
          lat = gps.lat;
          lng = gps.lng;
        } catch {
          if (lat === undefined || lng === undefined) {
            throw new Error(
              "Activa el GPS o define un origen para buscar cerca.",
            );
          }
        }
        const results = await fetchNearbyHealthCenters(lat!, lng!);
        if (cancelled) {
          return;
        }
        setLists(results);
        if (results.hospitals.length === 0 && results.clinics.length === 0) {
          setHealthError("No se encontraron hospitales o clínicas cerca.");
        }
      } catch (error) {
        if (!cancelled) {
          setHealthError(
            error instanceof Error
              ? error.message
              : "No se pudieron cargar hospitales o clínicas.",
          );
        }
      } finally {
        if (!cancelled) {
          setHealthLoading(false);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
    // El centro de respaldo es un objeto nuevo en cada render; solo buscar al abrir.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  async function handleSelectPlace(place: NearbyHealthPlace) {
    onClose();
    await openWazeNavigation({
      address: place.address,
      lat: place.lat,
      lng: place.lng,
    });
  }

  const hasResults =
    lists.hospitals.length > 0 || lists.clinics.length > 0;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View
        className="flex-1 justify-end"
        style={{ backgroundColor: "rgba(17, 22, 34, 0.72)" }}
      >
        <View
          className="max-h-[75%] px-5 pb-8 pt-3"
          style={{
            backgroundColor: MOBILITY.canvas,
            borderTopLeftRadius: 24,
            borderTopRightRadius: 24,
            borderWidth: 1,
            borderColor: MOBILITY.border,
          }}
        >
          <View className="mb-3 flex-row items-center justify-between">
            <TacticalTitle size={17}>Hospitales y clínicas</TacticalTitle>
            <TouchableOpacity onPress={onClose}>
              <TacticalLabel tone="accent">Cerrar</TacticalLabel>
            </TouchableOpacity>
          </View>

          {healthLoading && (
            <View className="items-center py-10">
              <ActivityIndicator color={HERCOM_COLORS.primary} />
              <TacticalText size={12} className="mt-3">
                Buscando hospitales y clínicas…
              </TacticalText>
            </View>
          )}

          {healthError !== null && !healthLoading && (
            <Text
              className="py-6 text-center text-xs"
              style={{ fontFamily: MONO.medium, color: TACTICAL_COLORS.danger }}
            >
              {healthError}
            </Text>
          )}

          {!healthLoading && hasResults && (
            <View style={{ maxHeight: "100%" }}>
              {lists.hospitals.length > 0 && (
                <PlaceSection
                  title="Hospitales"
                  places={lists.hospitals}
                  onSelect={handleSelectPlace}
                />
              )}
              {lists.clinics.length > 0 && (
                <PlaceSection
                  title="Clínicas"
                  places={lists.clinics}
                  onSelect={handleSelectPlace}
                />
              )}
            </View>
          )}
        </View>
      </View>
    </Modal>
  );
}

function PlaceSection({
  title,
  places,
  onSelect,
}: {
  title: string;
  places: NearbyHealthPlace[];
  onSelect: (place: NearbyHealthPlace) => void;
}) {
  const canScroll = places.length > 2;

  return (
    <View className="mb-3">
      <TacticalLabel className="mb-2">
        {`${title} · ${places.length}`}
      </TacticalLabel>
      <View
        className="overflow-hidden"
        style={{
          borderRadius: 18,
          borderWidth: 1,
          borderColor: MOBILITY.border,
          backgroundColor: MOBILITY.surface,
        }}
      >
        <ScrollView
          style={{ maxHeight: 220 }}
          nestedScrollEnabled
          showsVerticalScrollIndicator
          keyboardShouldPersistTaps="handled"
        >
          {places.map((place) => (
            <TouchableOpacity
              key={place.placeId}
              onPress={() => void onSelect(place)}
              className="mb-px px-4 py-3"
              style={{
                backgroundColor: MOBILITY.surface,
                borderBottomWidth: 1,
                borderBottomColor: MOBILITY.border,
              }}
            >
              <TacticalLabel tone="text">
                {place.name}
              </TacticalLabel>
              <TacticalText size={11} className="mt-0.5">
                {place.address}
              </TacticalText>
              <View className="mt-1.5 flex-row flex-wrap items-center gap-2">
                <TacticalStatus
                  label={formatDistanceKm(place.distanceMeters)}
                  tone="idle"
                />
                {place.openNow === true && (
                  <TacticalStatus label="Abierto ahora" tone="success" />
                )}
                {place.openNow === false && (
                  <TacticalStatus label="Cerrado ahora" tone="warning" />
                )}
                <View style={healthStyles.goBadge}>
                  <Text style={healthStyles.goText}>Ir</Text>
                  <Ionicons
                    name="arrow-forward"
                    size={14}
                    color={HERCOM_COLORS.white}
                  />
                </View>
              </View>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {canScroll && (
          <View
            className="items-center py-2.5"
            style={{
              borderTopWidth: 1,
              borderTopColor: MOBILITY.border,
              backgroundColor: MOBILITY.well,
            }}
          >
            <View
              className="h-2 w-2"
              style={{ backgroundColor: TACTICAL_COLORS.steel }}
            />
            <View
              className="mt-1 h-1.5 w-1.5"
              style={{ backgroundColor: TACTICAL_COLORS.steel, opacity: 0.5 }}
            />
          </View>
        )}
      </View>
    </View>
  );
}

const healthStyles = StyleSheet.create({
  goBadge: {
    marginLeft: "auto",
    minHeight: 30,
    paddingHorizontal: 12,
    borderRadius: 15,
    backgroundColor: HERCOM_COLORS.primary,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
  },
  goText: {
    fontFamily: POPPINS.semibold,
    fontSize: 13,
    color: HERCOM_COLORS.white,
  },
});
