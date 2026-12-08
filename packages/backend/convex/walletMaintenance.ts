import { v } from "convex/values";
import { internalMutation } from "./_generated/server";

/**
 * Limpieza operativa de recargas MP y ledger de billetera.
 * Solo vía CLI: `npx convex run walletMaintenance:purgeWalletTopUpData '{"confirm":"PURGE_WALLET_TOPUPS"}' --prod`
 */
export const purgeWalletTopUpData = internalMutation({
  args: { confirm: v.literal("PURGE_WALLET_TOPUPS") },
  handler: async (ctx) => {
    const orders = await ctx.db.query("walletTopUpOrders").collect();
    for (const order of orders) {
      await ctx.db.delete(order._id);
    }

    const transactions = await ctx.db.query("walletTransactions").collect();
    for (const tx of transactions) {
      await ctx.db.delete(tx._id);
    }

    const wallets = await ctx.db.query("driverWallets").collect();
    const now = Date.now();
    for (const wallet of wallets) {
      await ctx.db.patch(wallet._id, { balance: 0, updatedAt: now });
    }

    const drivers = await ctx.db.query("drivers").collect();
    return {
      driversUntouched: drivers.length,
      deletedWalletTopUpOrders: orders.length,
      deletedWalletTransactions: transactions.length,
      driverWalletsZeroed: wallets.length,
    };
  },
});