import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useQuery } from "convex/react";
import { api } from "@proyecto/backend";
import type { Doc } from "@proyecto/backend/dataModel";
import {
  loadAppMode,
  loadDriverRegistrationOpen,
  saveAppMode,
  saveDriverRegistrationOpen,
  type AppMode,
} from "../lib/appMode";
import { View } from "react-native";
import { BRAND_SPLASH_BACKGROUND } from "../constants/brandSplash";

type DriverApplicationStatus = Doc<"driverApplications">["status"] | null;

type AppModeContextValue = {
  mode: AppMode;
  setMode: (mode: AppMode) => Promise<void>;
  hasDriverProfile: boolean;
  canUseDriverMode: boolean;
  canUseClientMode: boolean;
  driverApplicationStatus: DriverApplicationStatus;
  hasPendingDriverApplication: boolean;
  showDriverRegistration: boolean;
  openDriverRegistration: () => void;
  closeDriverRegistration: () => void;
  userName: string;
};

const AppModeContext = createContext<AppModeContextValue | null>(null);

export function AppModeProvider({ children }: { children: ReactNode }) {
  const meQuery = useQuery(api.users.getMe);
  const driverQuery = useQuery(api.drivers.getMyDriverProfile);
  const applicationQuery = useQuery(api.driverApplications.getMyApplication);
  const cacheRef = useRef<{
    me: Doc<"users"> | null;
    driver: Doc<"drivers"> | null;
    application: Doc<"driverApplications"> | null;
  } | null>(null);
  const liveReady =
    meQuery !== undefined &&
    driverQuery !== undefined &&
    applicationQuery !== undefined;
  if (liveReady) {
    cacheRef.current = {
      me: meQuery,
      driver: driverQuery,
      application: applicationQuery,
    };
  }
  const me = liveReady ? meQuery : cacheRef.current?.me;
  const driver = liveReady ? driverQuery : cacheRef.current?.driver;
  const application = liveReady ? applicationQuery : cacheRef.current?.application;

  useEffect(() => {
    if (liveReady && cacheRef.current !== null) {
      setBootstrapped(true);
    }
  }, [liveReady]);
  const [mode, setModeState] = useState<AppMode>("client");
  const [ready, setReady] = useState(false);
  const [bootstrapped, setBootstrapped] = useState(false);
  const [showDriverRegistration, setShowDriverRegistration] = useState(false);

  const hasDriverProfile = driver != null;
  const canUseDriverMode = hasDriverProfile;
  const canUseClientMode =
    me != null && me.role !== "admin" && me.role !== "superadmin";
  const driverApplicationStatus = application?.status ?? null;
  const hasPendingDriverApplication = application?.status === "pending";

  useEffect(() => {
    if (me === undefined || driver === undefined || application === undefined) {
      return;
    }

    void (async () => {
      const stored = await loadAppMode();
      if (stored === "driver" && hasDriverProfile) {
        setModeState("driver");
      } else if (stored === "client" && canUseClientMode) {
        setModeState("client");
      } else if (hasDriverProfile && !canUseClientMode) {
        setModeState("driver");
      } else {
        setModeState("client");
      }
      const registrationOpen = await loadDriverRegistrationOpen();
      if (
        registrationOpen &&
        !hasDriverProfile &&
        application?.status !== "pending"
      ) {
        setShowDriverRegistration(true);
      }
      setReady(true);
    })();
  }, [application, canUseClientMode, driver, hasDriverProfile, me]);

  const setMode = useCallback(
    async (nextMode: AppMode) => {
      if (nextMode === "driver" && !canUseDriverMode) {
        return;
      }
      if (nextMode === "client" && !canUseClientMode) {
        return;
      }
      setModeState(nextMode);
      await saveAppMode(nextMode);
    },
    [canUseClientMode, canUseDriverMode],
  );

  const value = useMemo(
    (): AppModeContextValue => ({
      mode,
      setMode,
      hasDriverProfile,
      canUseDriverMode,
      canUseClientMode,
      driverApplicationStatus,
      hasPendingDriverApplication,
      showDriverRegistration,
      openDriverRegistration: () => {
        setShowDriverRegistration(true);
        void saveDriverRegistrationOpen(true);
      },
      closeDriverRegistration: () => {
        setShowDriverRegistration(false);
        void saveDriverRegistrationOpen(false);
      },
      userName: me?.name ?? me?.email ?? "",
    }),
    [
      canUseClientMode,
      canUseDriverMode,
      driverApplicationStatus,
      hasDriverProfile,
      hasPendingDriverApplication,
      me?.email,
      me?.name,
      mode,
      setMode,
      showDriverRegistration,
    ],
  );

  const queriesPending =
    me === undefined || driver === undefined || application === undefined;
  if (!bootstrapped && (queriesPending || !ready)) {
    return (
      <View style={{ flex: 1, backgroundColor: BRAND_SPLASH_BACKGROUND }} />
    );
  }

  return (
    <AppModeContext.Provider value={value}>{children}</AppModeContext.Provider>
  );
}

export function useAppMode(): AppModeContextValue {
  const context = useContext(AppModeContext);
  if (context === null) {
    throw new Error("useAppMode debe usarse dentro de AppModeProvider.");
  }
  return context;
}
