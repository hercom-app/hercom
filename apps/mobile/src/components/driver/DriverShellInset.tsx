import { createContext, useContext, type ReactNode } from "react";
import { useSafeAreaInsets } from "react-native-safe-area-context";

/**
 * Cuando la franja está en el flujo, el shell ya aplicó el notch.
 * Las pantallas no deben sumarlo otra vez.
 */
const DriverNotchOwnedContext = createContext(false);

export function DriverSafeTopProvider({
  notchOwned,
  children,
}: {
  notchOwned: boolean;
  children: ReactNode;
}) {
  return (
    <DriverNotchOwnedContext.Provider value={notchOwned}>
      {children}
    </DriverNotchOwnedContext.Provider>
  );
}

/** Aire superior. Si la franja ya reservó el notch, solo queda el extra de la pantalla. */
export function useDriverTopInset(extra = 0): number {
  const insets = useSafeAreaInsets();
  const notchOwned = useContext(DriverNotchOwnedContext);
  return (notchOwned ? 0 : insets.top) + extra;
}
