import type { Doc } from "../_generated/dataModel";

export function normalizeWalletPen(amount: number): number {
  return Math.round(amount * 100) / 100;
}

export type WalletLedgerSummary = {
  totalTopUpsPen: number;
  totalCommissionsPen: number;
  balancePen: number;
};

/**
 * Saldo de billetera = suma de recargas (pagos a Hercom) − comisiones descontadas.
 * Solo cuenta `top_up` y `commission_debit` (trip_debit es legacy y no entra).
 */
export function summarizeWalletLedger(
  transactions: Array<Pick<Doc<"walletTransactions">, "type" | "amount">>,
): WalletLedgerSummary {
  let topUps = 0;
  let commissions = 0;
  for (const tx of transactions) {
    if (tx.type === "top_up") {
      topUps += tx.amount;
    } else if (tx.type === "commission_debit") {
      commissions += tx.amount;
    }
  }
  const totalTopUpsPen = normalizeWalletPen(topUps);
  const totalCommissionsPen = normalizeWalletPen(commissions);
  return {
    totalTopUpsPen,
    totalCommissionsPen,
    balancePen: normalizeWalletPen(totalTopUpsPen - totalCommissionsPen),
  };
}