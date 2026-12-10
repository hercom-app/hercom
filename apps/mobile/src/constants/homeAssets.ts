import type { ImageSourcePropType } from "react-native";

/** Cambia en cada publicación EAS Update para confirmar en el dispositivo que llegó el bundle. */
export const HOME_UI_REVISION = "36";

/** Tarjetas «Nuestros servicios» en el home del cliente (`HomeServicesRail`). */
export const SERVICE_PHOTOS = {
  /** Misma foto Pexels 9519973 que antes (URL); empaquetada para no depender de red. */
  premium: require("../../assets/images/services/chofer-premium.jpg"),
  corporativo: require("../../assets/images/services/chofer-corporativo.jpg"),
  seguro: require("../../assets/images/services/chofer-seguro.jpg"),
  flota: require("../../assets/images/services/chofer-flota.jpg"),
} as const satisfies Record<string, ImageSourcePropType>;