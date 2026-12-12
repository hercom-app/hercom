import type { ReactNode } from "react";
import { View } from "react-native";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { HERCOM_COLORS } from "../../constants/theme";
import { MAP_CONTROL_SIZE } from "./FloatingCircleButton";

type MapScreenLayoutProps = {
  map: ReactNode;
  topOverlay?: ReactNode;
  /** Si viene, reemplaza el margen del notch (la franja roja ya lo ocupó). */
  safeTop?: number;
  bottomSheet?: ReactNode;
  /** FABs flotantes sobre el mapa (HelpFab, recenter, etc.) */
  mapOverlay?: ReactNode;
};

/**
 * Velo blanco que se desvanece hacia el mapa: mantiene legibles los iconos
 * oscuros de la barra de estado y evita que los rótulos de calles compitan con
 * los controles superiores.
 */
function TopScrim({ height }: { height: number }) {
  return (
    <View
      pointerEvents="none"
      style={{ position: "absolute", top: 0, left: 0, right: 0, height }}
    >
      <Svg width="100%" height="100%">
        <Defs>
          <LinearGradient id="mapTopScrim" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={HERCOM_COLORS.white} stopOpacity={0.92} />
            <Stop offset="0.55" stopColor={HERCOM_COLORS.white} stopOpacity={0.55} />
            <Stop offset="1" stopColor={HERCOM_COLORS.white} stopOpacity={0} />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#mapTopScrim)" />
      </Svg>
    </View>
  );
}

/** Layout mapa fullscreen + overlays — patrón Uber. */
export function MapScreenLayout({
  map,
  topOverlay,
  bottomSheet,
  mapOverlay,
  safeTop,
}: MapScreenLayoutProps) {
  const insets = useSafeAreaInsets();
  const topInset = safeTop ?? insets.top + 8;

  return (
    <View className="flex-1" style={{ backgroundColor: HERCOM_COLORS.mapFallback }}>
      {map}
      {mapOverlay !== undefined && (
        <View pointerEvents="box-none" className="absolute inset-0">
          {mapOverlay}
        </View>
      )}
      {topOverlay !== undefined && (
        <>
          <TopScrim height={topInset + MAP_CONTROL_SIZE + 28} />
          <View
            pointerEvents="box-none"
            className="absolute left-0 right-0 top-0 z-10 px-4"
            style={{ paddingTop: topInset }}
          >
            {topOverlay}
          </View>
        </>
      )}
      {bottomSheet !== undefined && (
        <View pointerEvents="box-none" className="absolute bottom-0 left-0 right-0 z-20">
          {bottomSheet}
        </View>
      )}
    </View>
  );
}
