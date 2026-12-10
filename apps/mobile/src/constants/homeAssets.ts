import type { ImageSourcePropType } from "react-native";

/** Cambia en cada publicación EAS Update para confirmar en el dispositivo que llegó el bundle. */
export const HOME_UI_REVISION = "38";

/** Tarjetas «Nuestros servicios» en el home del cliente (`HomeServicesRail`). */
export const SERVICE_PHOTOS = {
  /** Foto comercial de hercom.pe: chofer HERCOM y cliente, empaquetada sin red. */
  premium: require("../../assets/images/services/chofer-premium.jpg"),
  corporativo: require("../../assets/images/services/chofer-corporativo.jpg"),
  seguro: require("../../assets/images/services/chofer-seguro.jpg"),
  flota: require("../../assets/images/services/chofer-flota.jpg"),
} as const satisfies Record<string, ImageSourcePropType>;