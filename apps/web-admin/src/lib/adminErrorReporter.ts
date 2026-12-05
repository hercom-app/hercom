import type { ConvexReactClient } from "convex/react";
import { api } from "@proyecto/backend";

let convexClient: ConvexReactClient | null = null;

export function bindAdminConvexClient(client: ConvexReactClient): void {
  convexClient = client;
}

export function reportAdminPanelError(args: {
  action: string;
  message: string;
  detail?: string;
}): void {
  if (convexClient === null) {
    console.error("[hercom-admin]", args.action, args.message, args.detail ?? "");
    return;
  }
  void convexClient.mutation(api.adminLogs.record, args).catch((reportError) => {
    console.error("[hercom-admin] No se pudo registrar en adminLogs", reportError);
  });
}