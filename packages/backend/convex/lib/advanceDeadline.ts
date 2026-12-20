import { internal } from "../_generated/api";
import type { Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
import { ADVANCE_REMINDER_MS, ADVANCE_TIMEOUT_MS } from "./constants";

/** Programa el aviso de 5 min y la cancelación de 10 min tras asignar chofer. */
export async function scheduleAdvanceDeadline(
  ctx: MutationCtx,
  serviceId: Id<"services">,
): Promise<void> {
  await ctx.scheduler.runAfter(
    ADVANCE_REMINDER_MS,
    internal.services.remindUnpaidAdvance,
    { serviceId },
  );
  await ctx.scheduler.runAfter(
    ADVANCE_TIMEOUT_MS,
    internal.services.cancelUnpaidAdvance,
    { serviceId },
  );
}
