import type { ReactNode } from "react";
import { View } from "react-native";
import { useAppTheme } from "../contexts/ThemeContext";
import { CLIENT_ACCOUNT_CANVAS } from "./client/ClientAccountUi";
import { UberScreenHeader } from "./uber/UberScreenHeader";

type AccountScreenShellProps = {
  title: string;
  subtitle?: string;
  onOpenMenu?: () => void;
  children: ReactNode;
  /** `passenger` = canvas AceBus (Mi Información). `tactical` = legado. */
  variant?: "light" | "tactical" | "passenger";
};

/** Cabecera limpia + contenido — Ayuda, Seguridad, Mi Información. */
export function AccountScreenShell({
  title,
  subtitle,
  onOpenMenu,
  children,
  variant = "light",
}: AccountScreenShellProps) {
  const { colors } = useAppTheme();
  const passenger = variant === "passenger";
  return (
    <View
      className="flex-1"
      style={{
        backgroundColor: passenger ? CLIENT_ACCOUNT_CANVAS : colors.base,
      }}
    >
      <UberScreenHeader
        title={title}
        subtitle={subtitle}
        onOpenMenu={onOpenMenu}
        variant="stack"
        {...(passenger
          ? {
              backgroundColor: CLIENT_ACCOUNT_CANVAS,
              titleFontSize: 26,
            }
          : {})}
        {...(passenger && subtitle === undefined
          ? {
              subtitle: "Tu cuenta de pasajero",
            }
          : {})}
      />
      <View className="flex-1">{children}</View>
    </View>
  );
}
