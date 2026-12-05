import { Component, type ErrorInfo, type ReactNode } from "react";
import { errorDetail } from "../lib/convexError";
import { reportAdminPanelError } from "../lib/adminErrorReporter";
import { AdminCard, AdminPage } from "./AdminLayout";
import { btnPrimaryClass } from "../lib/adminUi";

type AdminErrorBoundaryProps = {
  children: ReactNode;
  screen?: string;
};

type AdminErrorBoundaryState = {
  hasError: boolean;
  message: string;
};

export class AdminErrorBoundary extends Component<
  AdminErrorBoundaryProps,
  AdminErrorBoundaryState
> {
  override state: AdminErrorBoundaryState = {
    hasError: false,
    message: "",
  };

  static getDerivedStateFromError(error: Error): AdminErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || "Se produjo un error inesperado.",
    };
  }

  override componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("AdminErrorBoundary", error, errorInfo.componentStack);
    const screen = this.props.screen ?? "panel";
    reportAdminPanelError({
      action: `web-admin:${screen}`,
      message: error.message || "Error de pantalla",
      detail: [errorDetail(error), errorInfo.componentStack]
        .filter((part) => part !== "")
        .join("\n\n"),
    });
  }

  private handleRetry = () => {
    this.setState({ hasError: false, message: "" });
  };

  override render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <AdminPage>
        <AdminCard>
          <h1 className="font-display text-lg font-bold text-slate-900">
            No se pudo cargar esta sección
          </h1>
          <p className="mt-2 text-sm text-slate-600">{this.state.message}</p>
          <button
            type="button"
            onClick={this.handleRetry}
            className={`${btnPrimaryClass} mt-4`}
          >
            Reintentar
          </button>
        </AdminCard>
      </AdminPage>
    );
  }
}