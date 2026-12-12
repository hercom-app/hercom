/** Yape o Plin: el cliente los ve para adelantar el 25% antes de que el chofer salga. */
export function hasYapeOrPlin(driver: {
  yape?: string;
  plin?: string;
}): boolean {
  return (driver.yape?.trim() ?? "") !== "" || (driver.plin?.trim() ?? "") !== "";
}

/** Selfie que el cliente ve al recibir la oferta. */
export function hasOfferPhoto(driver: {
  publicPhotoStorageId?: string;
}): boolean {
  return driver.publicPhotoStorageId !== undefined;
}

/** Sin foto y sin Yape o Plin el chofer no puede tomar pedidos. */
export function canDriverTakeOrders(driver: {
  yape?: string;
  plin?: string;
  publicPhotoStorageId?: string;
}): boolean {
  return hasYapeOrPlin(driver) && hasOfferPhoto(driver);
}

export const MISSING_PAYOUT_OFFER_MESSAGE =
  "Pedidos no disponible complete la información";
