/** Yape o Plin obligatorios para ofertar (misma regla que Convex `hasYapeOrPlin`). */
export function hasDriverPayoutReady(driver: {
  yape?: string;
  plin?: string;
}): boolean {
  return (driver.yape?.trim() ?? "") !== "" || (driver.plin?.trim() ?? "") !== "";
}

export const DRIVER_ORDERS_UNAVAILABLE_MESSAGE =
  "Pedidos no disponibles: complete datos";