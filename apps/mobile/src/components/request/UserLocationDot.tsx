import { Marker } from "react-native-maps";
import { HERCOM_COLORS } from "../../constants/theme";
import { isValidMapCoordinate } from "../../lib/mapCoordinates";

type UserLocationDotProps = {
  latitude: number;
  longitude: number;
};

/**
 * Pin nativo. Un marcador con vista propia y `tracksViewChanges` cierra la app
 * en Android al montarse encima de Google Maps.
 */
export function UserLocationDot({ latitude, longitude }: UserLocationDotProps) {
  if (!isValidMapCoordinate(latitude, longitude)) {
    return null;
  }

  return (
    <Marker
      coordinate={{ latitude, longitude }}
      pinColor={HERCOM_COLORS.primary}
      tracksViewChanges={false}
      zIndex={2}
    />
  );
}
