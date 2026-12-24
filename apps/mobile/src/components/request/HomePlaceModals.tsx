import { useEffect, useState, type ReactNode } from "react";
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AddressAutocomplete } from "../AddressAutocomplete";
import { HERCOM_COLORS, POPPINS } from "../../constants/theme";
import { convexErrorMessage } from "../../lib/convexErrorMessage";
import type { AddressRegionFilter } from "../../lib/googlePlaces";
import type { RecentDestination } from "../../lib/recentDestinations";
import { ClockGlyph, HomeGlyph, StarGlyph } from "./RouteIcons";

export type PlaceDraft = {
  address: string;
  lat: number;
  lng: number;
};

function saveErrorMessage(error: unknown): string {
  return convexErrorMessage(error, "No se pudo guardar el lugar.");
}

function ModalHeader({ title, onClose }: { title: string; onClose: () => void }) {
  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        marginBottom: 16,
      }}
    >
      <Text style={{ fontFamily: POPPINS.bold, fontSize: 20, color: HERCOM_COLORS.text }}>
        {title}
      </Text>
      <TouchableOpacity activeOpacity={0.7} onPress={onClose} accessibilityRole="button" accessibilityLabel="Cerrar" hitSlop={8}>
        <Text style={{ fontFamily: POPPINS.semibold, fontSize: 15, color: HERCOM_COLORS.primary }}>
          Cerrar
        </Text>
      </TouchableOpacity>
    </View>
  );
}

export function HomePlaceEditor({
  visible,
  title,
  region,
  gpsCenter,
  onClose,
  onSave,
  onLocateOnMap,
}: {
  visible: boolean;
  title: string;
  region: AddressRegionFilter;
  gpsCenter?: { lat: number; lng: number };
  onClose: () => void;
  onSave: (place: PlaceDraft) => Promise<void>;
  onLocateOnMap?: () => void;
}) {
  const insets = useSafeAreaInsets();
  const [draft, setDraft] = useState("");
  const [saving, setSaving] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  useEffect(() => {
    if (!visible) {
      setDraft("");
      setSaving(false);
      setLocalError(null);
    }
  }, [visible]);

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={{ flex: 1, backgroundColor: HERCOM_COLORS.white }}
      >
        <View
          style={{
            flex: 1,
            paddingHorizontal: 16,
            paddingTop: insets.top + 18,
            paddingBottom: insets.bottom + 24,
          }}
        >
          <ModalHeader title={title} onClose={onClose} />
          <AddressAutocomplete
            key={visible ? "place-editor-open" : "place-editor-closed"}
            value={draft}
            onChangeText={(value) => {
              setDraft(value);
              setLocalError(null);
            }}
            onPlaceSelected={(place) => {
              setDraft(place.address);
              void (async () => {
                setSaving(true);
                setLocalError(null);
                try {
                  await onSave({ address: place.address, lat: place.lat, lng: place.lng });
                } catch (error) {
                  setLocalError(saveErrorMessage(error));
                } finally {
                  setSaving(false);
                }
              })();
            }}
            expandedList
            autoFocus
            placeholder="Busca la dirección"
            region={region}
            {...(gpsCenter !== undefined ? { gpsCenter } : {})}
            disabled={saving}
          />
          {onLocateOnMap !== undefined && (
            <TouchableOpacity
              activeOpacity={0.75}
              onPress={onLocateOnMap}
              accessibilityRole="button"
              accessibilityLabel={`Ubicar ${title.toLowerCase()} en el mapa`}
              style={{ marginTop: 16 }}
            >
              <View
                style={{
                  borderRadius: 14,
                  borderWidth: 1.5,
                  borderColor: HERCOM_COLORS.primary,
                  backgroundColor: HERCOM_COLORS.white,
                  paddingVertical: 14,
                  alignItems: "center",
                }}
              >
                <Text style={{ fontFamily: POPPINS.semibold, fontSize: 15, color: HERCOM_COLORS.primary }}>
                  Ubicar en el mapa
                </Text>
              </View>
            </TouchableOpacity>
          )}
          {localError !== null && (
            <Text
              style={{
                marginTop: 10,
                fontFamily: POPPINS.medium,
                fontSize: 13,
                color: HERCOM_COLORS.danger,
              }}
            >
              {localError}
            </Text>
          )}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

export type HomePlaceListItem = {
  key: string;
  label: string;
  place: RecentDestination;
  icon: "home" | "star" | "recent";
  onRemove?: () => void;
};

function PlaceRowIcon({ icon }: { icon: HomePlaceListItem["icon"] }) {
  let glyph: ReactNode;
  if (icon === "home") {
    glyph = <HomeGlyph size={20} color={HERCOM_COLORS.primary} />;
  } else if (icon === "star") {
    glyph = <StarGlyph size={20} color={HERCOM_COLORS.primary} filled />;
  } else {
    glyph = <ClockGlyph size={20} color={HERCOM_COLORS.text} />;
  }
  return (
    <View
      style={{
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: HERCOM_COLORS.surfaceMuted,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      {glyph}
    </View>
  );
}

function SectionLabel({ children }: { children: string }) {
  return (
    <Text
      style={{
        marginTop: 8,
        marginBottom: 2,
        fontFamily: POPPINS.medium,
        fontSize: 13,
        color: HERCOM_COLORS.textMuted,
      }}
    >
      {children}
    </Text>
  );
}

function PlaceRow({
  item,
  onSelect,
}: {
  item: HomePlaceListItem;
  onSelect: (place: RecentDestination) => void;
}) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
      <TouchableOpacity
        activeOpacity={0.7}
        onPress={() => onSelect(item.place)}
        accessibilityRole="button"
        accessibilityLabel={`${item.label}: ${item.place.title}`}
        style={{ flex: 1, minWidth: 0 }}
      >
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 12,
            paddingVertical: 12,
          }}
        >
          <PlaceRowIcon icon={item.icon} />
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text
              numberOfLines={1}
              style={{ fontFamily: POPPINS.semibold, fontSize: 16, color: HERCOM_COLORS.text }}
            >
              {item.icon === "recent" ? item.place.title : item.label}
            </Text>
            <Text
              numberOfLines={1}
              style={{
                marginTop: 2,
                fontFamily: POPPINS.regular,
                fontSize: 13,
                color: HERCOM_COLORS.textMuted,
              }}
            >
              {item.icon === "recent" ? (item.place.subtitle ?? "") : item.place.address}
            </Text>
          </View>
        </View>
      </TouchableOpacity>
      {item.onRemove !== undefined && (
        <TouchableOpacity
          activeOpacity={0.65}
          onPress={item.onRemove}
          accessibilityRole="button"
          accessibilityLabel={`Quitar ${item.label}`}
          hitSlop={8}
          style={{ paddingHorizontal: 8 }}
        >
          <Text style={{ fontFamily: POPPINS.semibold, fontSize: 14, color: HERCOM_COLORS.danger }}>
            Quitar
          </Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

export function HomePlacesModal({
  visible,
  saved,
  recents,
  onClose,
  onSelect,
}: {
  visible: boolean;
  saved: HomePlaceListItem[];
  recents: HomePlaceListItem[];
  onClose: () => void;
  onSelect: (place: RecentDestination) => void;
}) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View
        style={{
          flex: 1,
          backgroundColor: HERCOM_COLORS.white,
          paddingHorizontal: 16,
          paddingTop: insets.top + 18,
        }}
      >
        <ModalHeader title="Tus lugares" onClose={onClose} />
        <ScrollView
          contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
          showsVerticalScrollIndicator={false}
        >
          <SectionLabel>Guardados</SectionLabel>
          {saved.length === 0 ? (
            <Text
              style={{
                paddingVertical: 12,
                fontFamily: POPPINS.regular,
                fontSize: 14,
                lineHeight: 20,
                color: HERCOM_COLORS.textMuted,
              }}
            >
              Aún no guardas lugares. Toca Casa, Favorito 1 o Favorito 2 para agregarlos.
            </Text>
          ) : (
            saved.map((item) => <PlaceRow key={item.key} item={item} onSelect={onSelect} />)
          )}

          {recents.length > 0 && (
            <>
              <SectionLabel>Recientes</SectionLabel>
              {recents.map((item) => (
                <PlaceRow key={item.key} item={item} onSelect={onSelect} />
              ))}
            </>
          )}
        </ScrollView>
      </View>
    </Modal>
  );
}
