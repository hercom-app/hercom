/** Yape o Plin obligatorios para ofertar (misma regla que Convex `hasYapeOrPlin`). */
export function hasDriverPayoutReady(driver: {
  yape?: string;
  plin?: string;
}): boolean {
  return (driver.yape?.trim() ?? "") !== "" || (driver.plin?.trim() ?? "") !== "";
}

/** Selfie pública: el cliente la ve en la oferta. */
export function hasDriverOfferPhoto(driver: {
  publicPhotoStorageId?: string;
}): boolean {
  return driver.publicPhotoStorageId !== undefined;
}

/** Foto + Yape o Plin. Sin los dos, no hay pedidos. */
export function hasDriverOrdersReady(driver: {
  yape?: string;
  plin?: string;
  publicPhotoStorageId?: string;
}): boolean {
  return hasDriverPayoutReady(driver) && hasDriverOfferPhoto(driver);
}

export const DRIVER_ORDERS_UNAVAILABLE_MESSAGE =
  "Pedidos no disponible complete la información";