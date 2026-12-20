import { useEffect, useRef, useState } from "react";
import { ActivityIndicator, View } from "react-native";
import { useQuery } from "convex/react";
import { api } from "@proyecto/backend";
import type { Doc } from "@proyecto/backend/dataModel";
import { useAppMode } from "../contexts/AppModeContext";
import { useAppTheme } from "../contexts/ThemeContext";
import { setAppErrorScreen } from "../lib/appErrorReporter";
import { ClientPendingRating } from "../components/ClientPendingRating";
import { SystemRequirementsGate } from "../components/SystemRequirementsGate";
import { ClientDashboard } from "./ClientDashboard";
import { DriverDashboard } from "./DriverDashboard";
import { DriverRegisterScreen } from "./DriverRegisterScreen";

/**
 * Vista según modo activo (pasajero / chofer).
 * Un mismo usuario con perfil de chofer puede alternar sin cerrar sesión.
 */
export function HomeScreen() {
  const { colors } = useAppTheme();
  const driverQuery = useQuery(api.drivers.getMyDriverProfile);
  const driverCache = useRef<Doc<"drivers"> | null | undefined>(undefined);
  const [driverHydrated, setDriverHydrated] = useState(false);
  if (driverQuery !== undefined) {
    driverCache.current = driverQuery;
  }
  useEffect(() => {
    if (driverQuery !== undefined) {
      setDriverHydrated(true);
    }
  }, [driverQuery]);
  const driver = driverQuery !== undefined ? driverQuery : driverCache.current;
  const [clientInitialSection, setClientInitialSection] = useState("ciudad");
  const {
    mode,
    showDriverRegistration,
    closeDriverRegistration,
    hasDriverProfile,
  } = useAppMode();

  useEffect(() => {
    if (showDriverRegistration) {
      setAppErrorScreen("driver_register");
      return;
    }
    if (mode === "driver" && hasDriverProfile) {
      setAppErrorScreen("driver");
      return;
    }
    setAppErrorScreen("client");
  }, [hasDriverProfile, mode, showDriverRegistration]);

  if (driver === undefined) {
    if (!driverHydrated) {
      return (
        <View
          className="flex-1 items-center justify-center"
          style={{ backgroundColor: colors.base }}
        >
          <ActivityIndicator color={colors.accent} />
        </View>
      );
    }
    return null;
  }

  if (showDriverRegistration) {
    return (
      <DriverRegisterScreen
        onBack={() => {
          setClientInitialSection("ciudad");
          closeDriverRegistration();
        }}
        onSelectMenuSection={(section) => {
          setClientInitialSection(section);
          closeDriverRegistration();
        }}
        submitAsAuthenticated
        onSubmitSuccess={() => {
          setClientInitialSection("ciudad");
          closeDriverRegistration();
        }}
      />
    );
  }

  if (mode === "driver" && hasDriverProfile) {
    return (
      <SystemRequirementsGate mode="driver">
        <DriverDashboard />
      </SystemRequirementsGate>
    );
  }

  return (
    <SystemRequirementsGate mode="client">
      <ClientDashboard initialMenuSection={clientInitialSection} />
      <ClientPendingRating />
    </SystemRequirementsGate>
  );
}
