import { useEffect, useState } from "react";
import {
  Image,
  KeyboardAvoidingView,
  Linking,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
  type ImageSourcePropType,
} from "react-native";
import type { Id } from "@proyecto/backend/dataModel";
import { AddressAutocomplete } from "../AddressAutocomplete";
import { HERCOM_COLORS, POPPINS } from "../../constants/theme";
import {
  SAFETY_PRIORITY_PHOTO,
  SERVICE_DISCOVERY_IMAGES,
} from "../../constants/homeAssets";
import type { AddressRegionFilter } from "../../lib/googlePlaces";
import type { RecentDestination } from "../../lib/recentDestinations";
import {
  ChevronRightGlyph,
  ClockGlyph,
  HomeGlyph,
  SearchGlyph,
} from "./RouteIcons";

const SERVICE_DISCOVERY = [
  {
    key: "corporativo",
    title: "Chofer Corporativo",
    url: "https://hercom-landing.vercel.app/servicios/chofer-corporativo",
    image: SERVICE_DISCOVERY_IMAGES.corporativo,
  },
  {
    key: "premium",
    title: "Chofer Premium",
    url: "https://hercom-landing.vercel.app/servicios/chofer-premium",
    image: SERVICE_DISCOVERY_IMAGES.premium,
  },
  {
    key: "seguro",
    title: "Chofer Seguro",
    url: "https://hercom-landing.vercel.app/servicios/chofer-seguro",
    image: SERVICE_DISCOVERY_IMAGES.seguro,
  },
  {
    key: "flota",
    title: "Chofer de Flota",
    url: "https://hercom-landing.vercel.app/servicios/chofer-de-flota",
    image: SERVICE_DISCOVERY_IMAGES.flota,
  },
] as const;

const SERVICE_TILE_HEIGHT = 196;
const HORIZONTAL_PADDING = 16;
const GRID_GAP = 10;
const HOME_CARD_RADIUS = 18;
const HOME_HERO_SCRIM = "rgba(15, 23, 42, 0.62)";
const HOME_HERO_MUTED = "rgba(255, 255, 255, 0.82)";

const HOME_CARD_SHADOW = Platform.select({
  ios: {
    shadowColor: "#0F172A",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.07,
    shadowRadius: 14,
  },
  android: { elevation: 3 },
  default: {},
});

function homeElevatedCardStyle() {
  return {
    borderRadius: HOME_CARD_RADIUS,
    backgroundColor: HERCOM_COLORS.surface,
    borderWidth: 1,
    borderColor: HERCOM_COLORS.border,
    ...HOME_CARD_SHADOW,
  };
}

type SafetyFactTone = "danger" | "primary" | "plain";

const SAFETY_FACTS: readonly {
  key: string;
  label: string;
  value: string;
  caption: string;
  tone: SafetyFactTone;
}[] = [
  {
    key: "fallecidos",
    label: "Fallecidos en 2025",
    value: "2,979",
    caption: "Cerca de 8 muertes al día",
    tone: "plain",
  },
  {
    key: "accidente",
    label: "Multa con accidente",
    value: "S/ 5,500",
    caption: "Brevete cancelado de por vida",
    tone: "danger",
  },
  {
    key: "ebrio",
    label: "Multa por manejar ebrio",
    value: "S/ 2,750",
    caption: "Licencia suspendida 3 años",
    tone: "primary",
  },
  {
    key: "limite",
    label: "Límite de alcohol",
    value: "0.5 g/l",
    caption: "En sangre, conductor particular",
    tone: "plain",
  },
];

const SAFETY_FACT_SURFACE: Record<
  SafetyFactTone,
  { background: string; dot: string | null }
> = {
  danger: { background: "#FDEEF0", dot: HERCOM_COLORS.danger },
  primary: { background: HERCOM_COLORS.primarySoft, dot: HERCOM_COLORS.primary },
  plain: { background: HERCOM_COLORS.surface, dot: null },
};

const COMMERCIAL_BASE =
  process.env.EXPO_PUBLIC_LIVE_SHARE_BASE_URL?.replace(/\/$/, "") ??
  "https://hercom-landing.vercel.app";

function HomeEditorialSectionHeader({
  title,
  subtitle,
}: {
  title: string;
  subtitle: string;
}) {
  return (
    <View style={{ gap: 5 }}>
      <Text
        style={{
          fontFamily: POPPINS.bold,
          fontSize: 18,
          lineHeight: 24,
          color: HERCOM_COLORS.text,
        }}
      >
        {title}
      </Text>
      <Text
        style={{
          fontFamily: POPPINS.regular,
          fontSize: 14,
          lineHeight: 20,
          color: HERCOM_COLORS.textMuted,
        }}
      >
        {subtitle}
      </Text>
    </View>
  );
}

function SafetyFactCard({
  label,
  value,
  caption,
  tone,
}: Omit<(typeof SAFETY_FACTS)[number], "key">) {
  const surface = SAFETY_FACT_SURFACE[tone];
  return (
    <View
      accessible
      accessibilityLabel={`${label}: ${value}. ${caption}`}
      style={{
        flex: 1,
        minWidth: 0,
        minHeight: 132,
        borderRadius: 16,
        backgroundColor: surface.background,
        borderWidth: 1,
        borderColor: tone === "plain" ? HERCOM_COLORS.border : "transparent",
        paddingHorizontal: 14,
        paddingTop: 14,
        paddingBottom: 14,
        justifyContent: "space-between",
      }}
    >
      {surface.dot !== null ? (
        <View
          style={{
            position: "absolute",
            top: 14,
            right: 14,
            width: 9,
            height: 9,
            borderRadius: 5,
            backgroundColor: surface.dot,
          }}
        />
      ) : null}
      <Text
        style={{
          paddingRight: surface.dot !== null ? 16 : 0,
          fontFamily: POPPINS.regular,
          fontSize: 13,
          lineHeight: 18,
          color: HERCOM_COLORS.textMuted,
        }}
      >
        {label}
      </Text>
      <View style={{ marginTop: 14 }}>
        <Text
          adjustsFontSizeToFit
          numberOfLines={1}
          style={{
            fontFamily: POPPINS.bold,
            fontSize: 26,
            lineHeight: 32,
            color: HERCOM_COLORS.text,
            fontVariant: ["tabular-nums"],
          }}
        >
          {value}
        </Text>
        <Text
          style={{
            marginTop: 2,
            fontFamily: POPPINS.medium,
            fontSize: 12,
            lineHeight: 16,
            color: HERCOM_COLORS.textSecondary,
          }}
        >
          {caption}
        </Text>
      </View>
    </View>
  );
}

function SafetyAwarenessBlock() {
  const factRows = [SAFETY_FACTS.slice(0, 2), SAFETY_FACTS.slice(2, 4)];
  return (
    <View style={{ ...homeElevatedCardStyle(), overflow: "hidden" }}>
      <View style={{ height: 232 }}>
        <Image
          source={SAFETY_PRIORITY_PHOTO}
          resizeMode="cover"
          accessibilityIgnoresInvertColors
          accessibilityLabel="Escena de un accidente de tránsito"
          style={{ width: "100%", height: "100%" }}
        />
        <View
          style={{
            position: "absolute",
            bottom: 0,
            left: 0,
            right: 0,
            paddingHorizontal: 16,
            paddingTop: 24,
            paddingBottom: 16,
            backgroundColor: HOME_HERO_SCRIM,
          }}
        >
          <Text
            style={{
              fontFamily: POPPINS.bold,
              fontSize: 16,
              lineHeight: 21,
              letterSpacing: 0.28,
              color: "#FFFFFF",
            }}
          >
            Tu seguridad es nuestra prioridad
          </Text>
          <Text
            style={{
              marginTop: 6,
              fontFamily: POPPINS.regular,
              fontSize: 13,
              lineHeight: 18,
              color: HOME_HERO_MUTED,
            }}
          >
            Conduce con responsabilidad o pide un chofer para remplazo.
          </Text>
        </View>
      </View>

      <View
        style={{
          paddingHorizontal: 14,
          paddingTop: 14,
          paddingBottom: 16,
          gap: 10,
          backgroundColor: HERCOM_COLORS.surface,
        }}
      >
        <Text
          style={{
            fontFamily: POPPINS.bold,
            fontSize: 17,
            lineHeight: 22,
            color: HERCOM_COLORS.text,
          }}
        >
          Tomar y manejar no es una anécdota
        </Text>
        {factRows.map((row) => (
          <View key={row.map((fact) => fact.key).join("-")} style={{ flexDirection: "row", gap: 10 }}>
            {row.map((fact) => (
              <SafetyFactCard
                key={fact.key}
                label={fact.label}
                value={fact.value}
                caption={fact.caption}
                tone={fact.tone}
              />
            ))}
          </View>
        ))}
        <Text
          style={{
            fontFamily: POPPINS.regular,
            fontSize: 12,
            lineHeight: 16,
            color: HERCOM_COLORS.textMuted,
          }}
        >
          Fuente: SINADEF y Reglamento Nacional de Tránsito.
        </Text>

        <Pressable
          onPress={() => {
            void Linking.openURL(`${COMMERCIAL_BASE}/cuidando-vidas`);
          }}
          accessibilityRole="link"
          accessibilityLabel="Infórmame más sobre cuidar vidas"
          style={({ pressed }) => ({
            marginTop: 6,
            height: 48,
            borderRadius: 14,
            backgroundColor: HERCOM_COLORS.primary,
            alignItems: "center",
            justifyContent: "center",
            opacity: pressed ? 0.88 : 1,
          })}
        >
          <Text
            style={{
              fontFamily: POPPINS.semibold,
              fontSize: 15,
              color: "#FFFFFF",
            }}
          >
            Infórmame más
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

function ServiceDiscoveryTile({
  title,
  image,
  onPress,
}: {
  title: string;
  image: ImageSourcePropType | null;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="link"
      accessibilityLabel={title}
      style={({ pressed }) => ({
        flex: 1,
        minWidth: 0,
        height: SERVICE_TILE_HEIGHT,
        opacity: pressed ? 0.94 : 1,
        transform: [{ scale: pressed ? 0.985 : 1 }],
      })}
    >
      <View
        collapsable={false}
        style={{
          flex: 1,
          ...homeElevatedCardStyle(),
          backgroundColor: "#F5F9FF",
          overflow: "hidden",
        }}
      >
        <View
          style={{
            position: "absolute",
            right: -36,
            bottom: -36,
            width: 150,
            height: 150,
            borderRadius: 75,
            backgroundColor: HERCOM_COLORS.primarySoft,
          }}
        />
        {image !== null ? (
          <Image
            source={image}
            resizeMode="contain"
            fadeDuration={0}
            accessibilityIgnoresInvertColors
            style={{
              position: "absolute",
              right: -6,
              bottom: 0,
              width: "82%",
              height: 128,
            }}
          />
        ) : null}
        <View style={{ paddingHorizontal: 14, paddingTop: 14, gap: 8 }}>
          <Text
            numberOfLines={2}
            style={{
              fontFamily: POPPINS.semibold,
              fontSize: 15,
              lineHeight: 20,
              color: HERCOM_COLORS.text,
            }}
          >
            {title}
          </Text>
          <View
            style={{
              alignSelf: "flex-start",
              flexDirection: "row",
              alignItems: "center",
              gap: 2,
              paddingLeft: 10,
              paddingRight: 6,
              paddingVertical: 4,
              borderRadius: 999,
              backgroundColor: HERCOM_COLORS.surface,
              borderWidth: 1,
              borderColor: HERCOM_COLORS.border,
            }}
          >
            <Text
              style={{
                fontFamily: POPPINS.medium,
                fontSize: 12,
                lineHeight: 16,
                color: HERCOM_COLORS.primary,
              }}
            >
              Ver más
            </Text>
            <ChevronRightGlyph size={14} color={HERCOM_COLORS.primary} />
          </View>
        </View>
      </View>
    </Pressable>
  );
}

function ServiceDiscoveryGrid() {
  const rows = [SERVICE_DISCOVERY.slice(0, 2), SERVICE_DISCOVERY.slice(2, 4)];
  return (
    <View style={{ width: "100%", gap: GRID_GAP }}>
      {rows.map((row) => (
        <View
          key={row.map((s) => s.key).join("-")}
          style={{ flexDirection: "row", width: "100%", gap: GRID_GAP }}
        >
          {row.map((service) => (
            <ServiceDiscoveryTile
              key={service.key}
              title={service.title}
              image={service.image}
              onPress={() => {
                void Linking.openURL(service.url);
              }}
            />
          ))}
        </View>
      ))}
    </View>
  );
}

export type HomeSavedPlace = RecentDestination & {
  id: Id<"savedPlaces">;
  kind: "home" | "favorite";
  label: string;
};

type PlaceDraft = {
  address: string;
  lat: number;
  lng: number;
};

type HomeRequestSheetProps = {
  recents: RecentDestination[];
  home: HomeSavedPlace | null;
  favorites: HomeSavedPlace[];
  placesReady: boolean;
  onSearchPress: () => void;
  onSelectRecent: (place: RecentDestination) => void;
  onSetHome: (place: PlaceDraft) => Promise<void>;
  onLocateHome: () => void;
  onSaveFavorite: (place: PlaceDraft) => Promise<void>;
  onRemovePlace: (placeId: Id<"savedPlaces">) => Promise<void>;
  addressRegion: AddressRegionFilter;
  gpsCenter?: { lat: number; lng: number };
  error: string | null;
  bottomInset: number;
};

function saveErrorMessage(error: unknown): string {
  if (error instanceof Error && error.message.trim() !== "") {
    return error.message;
  }
  return "No se pudo guardar el lugar.";
}

const PLACE_CHIP_HEIGHT = 60;

/** El borde va en un `View`: en Android un `Pressable` no pinta `borderWidth`. */
const PLACE_CHIP_BOX = {
  height: PLACE_CHIP_HEIGHT,
  flexDirection: "row" as const,
  alignItems: "center" as const,
  gap: 10,
  paddingHorizontal: 18,
  borderRadius: 14,
  borderWidth: 1,
  borderColor: "#D0D6DE",
  backgroundColor: "#FFFFFF",
};

const PLACE_CHIP_TEXT = {
  fontFamily: POPPINS.semibold,
  fontSize: 15,
  color: HERCOM_COLORS.text,
} as const;

function RecientesSectionHeader() {
  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: 10,
        marginTop: 6,
        marginBottom: 2,
      }}
    >
      <Text
        style={{
          fontFamily: POPPINS.medium,
          fontSize: 13,
          color: HERCOM_COLORS.textMuted,
        }}
      >
        Recientes
      </Text>
      <View style={{ flex: 1, height: 1, backgroundColor: HERCOM_COLORS.border }} />
    </View>
  );
}

function RecentRowIcon() {
  return (
    <View
      style={{
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: "#F3F4F6",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <ClockGlyph size={20} color={HERCOM_COLORS.text} />
    </View>
  );
}

function HomePlaceChip({
  onPress,
  onLongPress,
}: {
  onPress: () => void;
  onLongPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      accessibilityRole="button"
      accessibilityLabel="Casa"
      accessibilityHint="Mantén presionado para editar"
      style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}
    >
      <View style={PLACE_CHIP_BOX}>
        <HomeGlyph size={22} color={HERCOM_COLORS.primary} />
        <Text numberOfLines={1} style={PLACE_CHIP_TEXT}>
          Casa
        </Text>
      </View>
    </Pressable>
  );
}

/** Sin acción hasta que exista la vista de direcciones guardadas. */
function MorePlacesChip() {
  return (
    <View
      accessibilityRole="text"
      accessibilityLabel="Más direcciones, próximamente"
      style={PLACE_CHIP_BOX}
    >
      <Text numberOfLines={1} style={PLACE_CHIP_TEXT}>
        Más
      </Text>
      <ChevronRightGlyph size={18} color={HERCOM_COLORS.textMuted} />
    </View>
  );
}

function HomePlaceEditor({
  visible,
  region,
  gpsCenter,
  onClose,
  onSave,
  onLocateOnMap,
}: {
  visible: boolean;
  region: AddressRegionFilter;
  gpsCenter?: { lat: number; lng: number };
  onClose: () => void;
  onSave: (place: PlaceDraft) => Promise<void>;
  onLocateOnMap: () => void;
}) {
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
        style={{ flex: 1, backgroundColor: "#FFFFFF" }}
      >
        <View
          style={{
            flex: 1,
            paddingHorizontal: 16,
            paddingTop: 18,
            paddingBottom: 24,
          }}
        >
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              marginBottom: 16,
            }}
          >
            <Text
              style={{
                fontFamily: POPPINS.bold,
                fontSize: 20,
                color: HERCOM_COLORS.text,
              }}
            >
              Casa
            </Text>
            <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel="Cerrar" hitSlop={8}>
              <Text
                style={{
                  fontFamily: POPPINS.semibold,
                  fontSize: 15,
                  color: HERCOM_COLORS.primary,
                }}
              >
                Cerrar
              </Text>
            </Pressable>
          </View>
          <AddressAutocomplete
            key={visible ? "home-editor-open" : "home-editor-closed"}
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
                  await onSave({
                    address: place.address,
                    lat: place.lat,
                    lng: place.lng,
                  });
                } catch (error) {
                  setLocalError(saveErrorMessage(error));
                } finally {
                  setSaving(false);
                }
              })();
            }}
            expandedList
            autoFocus
            placeholder="Busca tu dirección"
            region={region}
            {...(gpsCenter !== undefined ? { gpsCenter } : {})}
            disabled={saving}
          />
          <Pressable
            onPress={onLocateOnMap}
            accessibilityRole="button"
            accessibilityLabel="Ubicar la casa en el mapa"
            style={{
              marginTop: 16,
              borderRadius: 14,
              backgroundColor: "#F3F4F6",
              paddingVertical: 14,
              alignItems: "center",
            }}
          >
            <Text
              style={{
                fontFamily: POPPINS.semibold,
                fontSize: 15,
                color: HERCOM_COLORS.text,
              }}
            >
              Ubicar en el mapa
            </Text>
          </Pressable>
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

export function HomeRequestSheet({
  recents,
  home,
  favorites,
  placesReady,
  onSearchPress,
  onSelectRecent,
  onSetHome,
  onLocateHome,
  onRemovePlace,
  addressRegion,
  gpsCenter,
  error,
  bottomInset,
}: HomeRequestSheetProps) {
  const [homeEditorOpen, setHomeEditorOpen] = useState(false);
  const savedAddresses = new Set(
    [home?.address, ...favorites.map((place) => place.address)]
      .filter((address): address is string => address !== undefined)
      .map((address) => address.trim().toLowerCase()),
  );
  const visibleRecents = recents.filter(
    (place) => !savedAddresses.has(place.address.trim().toLowerCase()),
  );

  return (
    <>
    <ScrollView
      style={{ flex: 1 }}
      nestedScrollEnabled
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator
      contentContainerStyle={{
        paddingHorizontal: HORIZONTAL_PADDING,
        paddingBottom: bottomInset + 48,
        flexGrow: 1,
      }}
    >
      <Pressable
        onPress={onSearchPress}
        accessibilityRole="button"
        accessibilityLabel="¿A dónde te llevará tu chofer para remplazo?"
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: 12,
          backgroundColor: HERCOM_COLORS.surface,
          borderRadius: HOME_CARD_RADIUS,
          borderWidth: 1,
          borderColor: HERCOM_COLORS.border,
          paddingHorizontal: 16,
          paddingVertical: 16,
          ...HOME_CARD_SHADOW,
        }}
      >
        <SearchGlyph size={22} color={HERCOM_COLORS.primary} />
        <Text
          style={{
            flex: 1,
            fontFamily: POPPINS.medium,
            fontSize: 16,
            lineHeight: 22,
            color: HERCOM_COLORS.textMuted,
          }}
        >
          ¿A dónde te llevará tu chofer para remplazo?
        </Text>
      </Pressable>

      {placesReady && (
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 12,
            paddingVertical: 14,
          }}
        >
          <HomePlaceChip
            onPress={() => {
              if (home === null) {
                setHomeEditorOpen(true);
                return;
              }
              onSelectRecent(home);
            }}
            onLongPress={() => setHomeEditorOpen(true)}
          />
          <MorePlacesChip />
        </View>
      )}

      {visibleRecents.length > 0 && (
        <View style={{ marginTop: 4 }}>
          <RecientesSectionHeader />
          {visibleRecents.map((place) => (
            <Pressable
              key={place.address}
              onPress={() => onSelectRecent(place)}
              accessibilityRole="button"
              accessibilityLabel={place.title}
              style={({ pressed }) => ({
                flexDirection: "row",
                alignItems: "center",
                gap: 12,
                paddingVertical: 12,
                opacity: pressed ? 0.7 : 1,
              })}
            >
              <RecentRowIcon />
              <View style={{ flex: 1 }}>
                <Text
                  numberOfLines={1}
                  style={{
                    fontFamily: POPPINS.semibold,
                    fontSize: 16,
                    color: HERCOM_COLORS.text,
                  }}
                >
                  {place.title}
                </Text>
                {place.subtitle !== undefined && (
                  <Text
                    numberOfLines={1}
                    style={{
                      marginTop: 2,
                      fontFamily: POPPINS.regular,
                      fontSize: 13,
                      color: HERCOM_COLORS.textMuted,
                    }}
                  >
                    {place.subtitle}
                  </Text>
                )}
              </View>
            </Pressable>
          ))}
        </View>
      )}

      <View style={{ marginTop: 24, gap: 26 }}>
        <View style={{ gap: 12 }}>
          <HomeEditorialSectionHeader
            title="Más formas de usar Hercom"
            subtitle="Explora servicios y contacta a un ejecutivo desde la web."
          />
          <ServiceDiscoveryGrid />
        </View>

        <View style={{ gap: 12 }}>
          <HomeEditorialSectionHeader
            title="Cuidamos de ti y tu familia"
            subtitle="Prevén accidentes y conoce cómo te respaldamos."
          />
          <SafetyAwarenessBlock />
        </View>
      </View>

      {error !== null && (
        <Text
          style={{
            marginTop: 14,
            textAlign: "center",
            fontFamily: POPPINS.medium,
            fontSize: 13,
            color: HERCOM_COLORS.danger,
          }}
        >
          {error}
        </Text>
      )}
    </ScrollView>
    <HomePlaceEditor
      visible={homeEditorOpen}
      region={addressRegion}
      {...(gpsCenter !== undefined ? { gpsCenter } : {})}
      onClose={() => setHomeEditorOpen(false)}
      onLocateOnMap={() => {
        setHomeEditorOpen(false);
        onLocateHome();
      }}
      onSave={async (place) => {
        await onSetHome(place);
        setHomeEditorOpen(false);
      }}
    />
    </>
  );
}
