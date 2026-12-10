import { useState } from "react";
import { Text, View } from "react-native";
import type { Id } from "@proyecto/backend/dataModel";
import { HERCOM_COLORS, POPPINS } from "../../constants/theme";
import type { AddressRegionFilter } from "../../lib/googlePlaces";
import type { RecentDestination } from "../../lib/recentDestinations";
import { HomeScrollSheet } from "./HomeScrollSheet";
import { HomeTripCard, type HomeShortcut } from "./HomeTripCard";
import { HomeServicesRail } from "./HomeServicesRail";
import { HomeSafetySection } from "./HomeSafetySection";
import {
  HomePlaceEditor,
  HomePlacesModal,
  type HomePlaceListItem,
  type PlaceDraft,
} from "./HomePlaceModals";

export type { PlaceDraft } from "./HomePlaceModals";

const HORIZONTAL_PADDING = 16;

const COMMERCIAL_BASE =
  process.env.EXPO_PUBLIC_LIVE_SHARE_BASE_URL?.replace(/\/$/, "") ??
  "https://hercom-landing.vercel.app";

const FAVORITE_LABELS = ["Favorito 1", "Favorito 2"] as const;

export type HomeSavedPlace = RecentDestination & {
  id: Id<"savedPlaces">;
  kind: "home" | "favorite";
  label: string;
};

type FavoriteSlot = 0 | 1;

type EditorTarget = { kind: "home" } | { kind: "favorite"; slot: FavoriteSlot };

type HomeRequestSheetProps = {
  collapsedHeight: number;
  expandedTop: number;
  originTitle: string;
  originSubtitle?: string;
  onOriginPress: () => void;
  recents: RecentDestination[];
  home: HomeSavedPlace | null;
  favorites: HomeSavedPlace[];
  placesReady: boolean;
  onSearchPress: () => void;
  onSelectRecent: (place: RecentDestination) => void;
  onSetHome: (place: PlaceDraft) => Promise<void>;
  onLocateHome: () => void;
  onSaveFavorite: (place: PlaceDraft & { label: string }) => Promise<void>;
  onRemovePlace: (placeId: Id<"savedPlaces">) => Promise<void>;
  addressRegion: AddressRegionFilter;
  gpsCenter?: { lat: number; lng: number };
  error: string | null;
  bottomInset: number;
};

/**
 * «Favorito 1» y «Favorito 2» se guardan con esa etiqueta; los favoritos antiguos
 * sin etiqueta ocupan los huecos libres en orden.
 */
function favoriteSlots(
  favorites: HomeSavedPlace[],
): [HomeSavedPlace | null, HomeSavedPlace | null] {
  const byLabel = (label: string) => favorites.find((place) => place.label === label) ?? null;
  let first = byLabel(FAVORITE_LABELS[0]);
  let second = byLabel(FAVORITE_LABELS[1]);
  const rest = favorites.filter((place) => place !== first && place !== second);
  first ??= rest.shift() ?? null;
  second ??= rest.shift() ?? null;
  return [first, second];
}

function sameAddress(left: string, right: string): boolean {
  return left.trim().toLowerCase() === right.trim().toLowerCase();
}

export function HomeRequestSheet({
  collapsedHeight,
  expandedTop,
  originTitle,
  originSubtitle,
  onOriginPress,
  recents,
  home,
  favorites,
  placesReady,
  onSearchPress,
  onSelectRecent,
  onSetHome,
  onLocateHome,
  onSaveFavorite,
  onRemovePlace,
  addressRegion,
  gpsCenter,
  error,
  bottomInset,
}: HomeRequestSheetProps) {
  const [editor, setEditor] = useState<EditorTarget | null>(null);
  const [placesOpen, setPlacesOpen] = useState(false);
  const slots = favoriteSlots(favorites);

  const shortcuts: HomeShortcut[] = [
    {
      key: "home",
      label: "Casa",
      icon: "home",
      saved: home !== null,
      onPress: () => (home === null ? setEditor({ kind: "home" }) : onSelectRecent(home)),
      onLongPress: () => setEditor({ kind: "home" }),
    },
    ...([0, 1] as const).map((slot): HomeShortcut => {
      const place = slots[slot];
      return {
        key: `favorite-${slot}`,
        label: FAVORITE_LABELS[slot],
        icon: "star",
        saved: place !== null,
        onPress: () =>
          place === null ? setEditor({ kind: "favorite", slot }) : onSelectRecent(place),
        onLongPress: () => setEditor({ kind: "favorite", slot }),
      };
    }),
  ];

  const savedItems: HomePlaceListItem[] = [
    ...(home !== null
      ? [{ key: home.id, label: "Casa", place: home, icon: "home" as const }]
      : []),
    ...favorites.map((place): HomePlaceListItem => {
      const slotIndex = slots.indexOf(place);
      return {
        key: place.id,
        label: slotIndex === 0 || slotIndex === 1 ? FAVORITE_LABELS[slotIndex] : place.label,
        place,
        icon: "star" as const,
        onRemove: () => {
          void onRemovePlace(place.id);
        },
      };
    }),
  ];

  const savedAddresses = [home, ...favorites]
    .filter((place): place is HomeSavedPlace => place !== null)
    .map((place) => place.address);
  const recentItems: HomePlaceListItem[] = recents
    .filter((place) => !savedAddresses.some((address) => sameAddress(address, place.address)))
    .map((place) => ({ key: place.address, label: place.title, place, icon: "recent" }));

  async function saveEditor(target: EditorTarget, place: PlaceDraft) {
    if (target.kind === "home") {
      await onSetHome(place);
      return;
    }
    const current = slots[target.slot];
    await onSaveFavorite({ ...place, label: FAVORITE_LABELS[target.slot] });
    if (current !== null && !sameAddress(current.address, place.address)) {
      await onRemovePlace(current.id);
    }
  }

  return (
    <>
      <HomeScrollSheet
        collapsedHeight={collapsedHeight}
        expandedTop={expandedTop}
        bottomInset={bottomInset}
      >
        <View style={{ paddingHorizontal: HORIZONTAL_PADDING, gap: 26 }}>
          <HomeTripCard
            originTitle={originTitle}
            {...(originSubtitle !== undefined ? { originSubtitle } : {})}
            onOriginPress={onOriginPress}
            onDestinationPress={onSearchPress}
            shortcuts={shortcuts}
            shortcutsReady={placesReady}
            onMorePress={() => setPlacesOpen(true)}
          />

          {error !== null && (
            <Text
              style={{
                marginTop: -12,
                textAlign: "center",
                fontFamily: POPPINS.medium,
                fontSize: 13,
                color: HERCOM_COLORS.danger,
              }}
            >
              {error}
            </Text>
          )}

          <HomeServicesRail
            commercialBaseUrl={COMMERCIAL_BASE}
            horizontalPadding={HORIZONTAL_PADDING}
          />

          <HomeSafetySection
            commercialBaseUrl={COMMERCIAL_BASE}
            horizontalPadding={HORIZONTAL_PADDING}
          />
        </View>
      </HomeScrollSheet>

      <HomePlaceEditor
        visible={editor !== null}
        title={
          editor === null || editor.kind === "home" ? "Casa" : FAVORITE_LABELS[editor.slot]
        }
        region={addressRegion}
        {...(gpsCenter !== undefined ? { gpsCenter } : {})}
        onClose={() => setEditor(null)}
        {...(editor?.kind === "home"
          ? {
              onLocateOnMap: () => {
                setEditor(null);
                onLocateHome();
              },
            }
          : {})}
        onSave={async (place) => {
          if (editor === null) {
            return;
          }
          await saveEditor(editor, place);
          setEditor(null);
        }}
      />

      <HomePlacesModal
        visible={placesOpen}
        saved={savedItems}
        recents={recentItems}
        onClose={() => setPlacesOpen(false)}
        onSelect={(place) => {
          setPlacesOpen(false);
          onSelectRecent(place);
        }}
      />
    </>
  );
}
