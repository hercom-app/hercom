import { Component, type ErrorInfo, type ReactNode } from "react";
import { View } from "react-native";
import * as Sentry from "@sentry/react-native";
import { reportAppError } from "../lib/appErrorReporter";
import {
  TacticalPanel,
  TacticalScreen,
  TacticalText,
  TacticalTitle,
} from "./tactical";
import { MobilityCtaButton } from "./MobilityCtaButton";

type AppErrorBoundaryProps = {
  children: ReactNode;
};

type AppErrorBoundaryState = {
  hasError: boolean;
};

export class AppErrorBoundary extends Component<
  AppErrorBoundaryProps,
  AppErrorBoundaryState
> {
  override state: AppErrorBoundaryState = {
    hasError: false,
  };

  static getDerivedStateFromError(): AppErrorBoundaryState {
    return { hasError: true };
  }

  override componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("AppErrorBoundary", error, errorInfo.componentStack);
    Sentry.captureException(error);
    void reportAppError({
      kind: "boundary",
      message: error.message || "Error de pantalla",
      stack: [error.stack, errorInfo.componentStack]
        .filter((part) => part !== undefined && part !== null && part !== "")
        .join("\n"),
    });
  }

  private handleRetry = () => {
    this.setState({ hasError: false });
  };

  override render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <TacticalScreen className="items-center justify-center px-6">
        <TacticalPanel corners className="w-full max-w-sm">
          <TacticalTitle size={18}>Hemos tenido un error</TacticalTitle>
          <TacticalText size={14} className="mt-2">
            Comunícate con Soporte.
          </TacticalText>
          <View className="mt-5">
            <MobilityCtaButton label="Reintentar" onPress={this.handleRetry} />
          </View>
        </TacticalPanel>
      </TacticalScreen>
    );
  }
}
