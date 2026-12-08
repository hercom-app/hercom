/** Debe coincidir con `walletTopUps` en Convex (validación servidor). */
export const WALLET_TOP_UP_MIN_PEN = 10;
export const WALLET_TOP_UP_MAX_PEN = 100;

/** Interpreta texto del chofer → soles (null si vacío o no numérico). */
export function parseTopUpAmountPen(text: string): number | null {
  const trimmed = text.trim().replace(/\s/g, "").replace(/,/g, ".");
  if (trimmed === "") {
    return null;
  }
  const normalized = trimmed.replace(/^s\/\s*/i, "");
  const value = Number.parseFloat(normalized);
  if (!Number.isFinite(value)) {
    return null;
  }
  return Math.round(value * 100) / 100;
}

export function validateTopUpAmountPen(amountPen: number | null): string | null {
  if (amountPen === null) {
    return "Indica cuánto quieres recargar.";
  }
  if (amountPen < WALLET_TOP_UP_MIN_PEN) {
    return `El monto mínimo es S/ ${WALLET_TOP_UP_MIN_PEN}.`;
  }
  if (amountPen > WALLET_TOP_UP_MAX_PEN) {
    return `El monto máximo es S/ ${WALLET_TOP_UP_MAX_PEN}.`;
  }
  return null;
}

function roundPen(value: number): number {
  return Math.round(value * 100) / 100;
}

export function formatWalletPen(amount: number): string {
  const sign = amount < 0 ? "-" : "";
  const abs = Math.abs(amount);
  const formatted =
    abs % 1 === 0 ? abs.toFixed(1) : abs.toFixed(2).replace(/\.?0+$/, "");
  return `${sign}S/ ${formatted}`;
}

export function formatPenAmount(amount: number): string {
  const rounded = roundPen(amount);
  return Number.isInteger(rounded)
    ? `${rounded} PEN`
    : `${rounded.toFixed(2)} PEN`;
}