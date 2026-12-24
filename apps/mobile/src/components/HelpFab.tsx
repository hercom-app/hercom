import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Image,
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
  TACTICAL_COLORS,
} from "../constants/theme";

type HelpFabProps = {
  /** Coordenadas de respaldo si el GPS falla (ej. origen del viaje). */
  fallbackCenter?: { lat: number; lng: number };
};

const EMPTY_LISTS: NearbyHealthLists = { hospitals: [], clinics: [] };

const ACTION_CARD = {
  borderRadius: MOBILITY.radius.card,
  backgroundColor: MOBILITY.surface,
  borderWidth: 1,
  borderColor: MOBILITY.border,
} as const;

function SecurityActionCard({
  icon,
  title,
  body,
  onPress,
  last = false,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  body: string;
  onPress: () => void;
  last?: boolean;
}) {
  return (
    <TouchableOpacity
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={title}
      activeOpacity={0.85}
      style={{
        ...ACTION_CARD,
        marginBottom: last ? 0 : 12,
        paddingHorizontal: 14,
        paddingVertical: 12,
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
      }}
    >
      <View
        style={{
          width: 40,
          height: 40,
          borderRadius: MOBILITY.radius.well,
          backgroundColor: MOBILITY.well,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Ionicons name={icon} size={20} color={MOBILITY.ink} />
      </View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text
          style={{
            fontFamily: POPPINS.semibold,
            fontSize: 15,
            lineHeight: 20,
            color: HERCOM_COLORS.text,
          }}
        >
          {title}
        </Text>
        <Text
          style={{
            marginTop: 2,
            fontFamily: POPPINS.regular,
            fontSize: 13,
            lineHeight: 18,
            color: HERCOM_COLORS.textMuted,
          }}
        >
          {body}
        </Text>
      </View>
      <Ionicons name="chevron-forward" size={18} color={MOBILITY.muted} />
    </TouchableOpacity>
  );
}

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
      <SecurityActionCard
        icon="shield-outline"
        title="Llamar a la policía"
        body={`Marca el ${HELP_CONTACTS.policePhone}`}
        onPress={() => void dialEmergency(HELP_CONTACTS.policePhone)}
      />
      <SecurityActionCard
        icon="flame-outline"
        title="Llamar a bomberos"
        body={`Marca el ${HELP_CONTACTS.firefightersPhone}`}
        onPress={() => void dialEmergency(HELP_CONTACTS.firefightersPhone)}
      />
      <SecurityActionCard
        icon="medkit-outline"
        title="Llamar al SAMU"
        body={`Marca el ${HELP_CONTACTS.ambulancePhone}`}
        onPress={() => void dialEmergency(HELP_CONTACTS.ambulancePhone)}
      />
      <SecurityActionCard
        icon="navigate-outline"
        title="Ir por atención médica"
        body="Te llevamos al centro de salud más cercano"
        last
        onPress={() => {
          if (onOpenHealth !== undefined) {
            onOpenHealth();
            return;
          }
          setHealthOpen(true);
        }}
      />
      <Image
        source={require("../../assets/images/seguridad.png")}
        accessibilityLabel="Seguridad: policía, SAMU y soporte"
        resizeMode="contain"
        style={{ width: "100%", height: 200, marginTop: 8 }}
      />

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
              backgroundColor: MOBILITY.canvas,
              borderTopLeftRadius: 24,
              borderTopRightRadius: 24,
              maxHeight: "88%",
            }}
          >
            <ScrollView showsVerticalScrollIndicator={false} bounces={false}>
            <View className="mb-5 items-center">
              <View
                className="h-1 w-10 rounded-full"
                style={{ backgroundColor: MOBILITY.border }}
              />
            </View>
            <Text
              style={{
                fontFamily: POPPINS.bold,
                fontSize: 22,
                lineHeight: 28,
                color: MOBILITY.ink,
              }}
            >
              Seguridad
            </Text>
            <View style={{ height: 16 }} />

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
              className="mt-2 items-center justify-center"
              style={{ minHeight: 48 }}
            >
              <Text
                style={{
                  fontFamily: POPPINS.semibold,
                  fontSize: 16,
                  color: MOBILITY.muted,
                }}
              >
                Cerrar
              </Text>
            </TouchableOpacity>
            </ScrollView>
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
            error instanceof Error &&
              error.message ===
                "Activa el GPS o define un origen para buscar cerca."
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
