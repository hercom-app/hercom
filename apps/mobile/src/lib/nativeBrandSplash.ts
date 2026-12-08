import { createContext, useContext } from "react";

/** Oculta expo-splash-screen tras la primera pintura de `splash-solid.png` en JS. */
export const NativeBrandSplashPaintedContext = createContext<(() => void) | null>(
  null,
);

export function useNativeBrandSplashPainted(): (() => void) | null {
  return useContext(NativeBrandSplashPaintedContext);
}