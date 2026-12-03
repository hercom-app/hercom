/** Cambia en cada publicación EAS Update para confirmar en el dispositivo que llegó el bundle. */
export const HOME_UI_REVISION = "21";

/** Foto de conciencia: ocupa toda la tarjeta «Tu seguridad es nuestra prioridad». */
export const SAFETY_PRIORITY_PHOTO = require("../../assets/images/safety/conciencia-accidente.jpg");

function pexelsPhoto(id: number): string {
  return `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&w=600`;
}

/** Fotos de Pexels (licencia libre, sin atribución obligatoria). */
export const SERVICE_PHOTOS = {
  seguro: pexelsPhoto(18275559),
  corporativo: pexelsPhoto(8052209),
  premium: pexelsPhoto(9519973),
  flota: pexelsPhoto(14797990),
} as const;
