/** Yape o Plin: el cliente los ve para adelantar el 25% antes de que el chofer salga. */
export function hasYapeOrPlin(driver: {
  yape?: string;
  plin?: string;
}): boolean {
  return (driver.yape?.trim() ?? "") !== "" || (driver.plin?.trim() ?? "") !== "";
}

export const MISSING_PAYOUT_OFFER_MESSAGE =
  "Pedidos no disponibles: complete datos (Yape o Plin en datos de cobro).";
