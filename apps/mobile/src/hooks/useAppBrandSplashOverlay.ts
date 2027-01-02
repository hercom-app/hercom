import { useEffect, useRef, useState } from "react";
import { AppState, type AppStateStatus } from "react-native";
import { useConvexAuth } from "convex/react";
import { shouldSuppressResumeBrandSplash } from "../lib/suppressResumeBrandSplash";

/** Breve splash de marca al volver del segundo plano (no hay splash nativo otra vez). */
const RESUME_SPLASH_MS = 550;

/**
 * Splash de marca encima de la app solo al reapertura desde background.
 * El arranque en frío usa únicamente expo-splash-screen (`AuthBootShell`).
 */
export function useAppBrandSplashOverlay(): boolean {
  const { isAuthenticated } = useConvexAuth();
  const [resumeSplash, setResumeSplash] = useState(false);
  const appStateRef = useRef<AppStateStatus>(AppState.currentState);
  const resumeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isAuthenticatedRef = useRef(isAuthenticated);

  useEffect(() => {
    isAuthenticatedRef.current = isAuthenticated;
  }, [isAuthenticated]);

  useEffect(() => {
    const subscription = AppState.addEventListener("change", (next) => {
      const previous = appStateRef.current;
      appStateRef.current = next;
      if (previous === "background" && next === "active") {
        if (isAuthenticatedRef.current || shouldSuppressResumeBrandSplash()) {
          return;
        }
        if (resumeTimerRef.current !== null) {
          clearTimeout(resumeTimerRef.current);
        }
        setResumeSplash(true);
        resumeTimerRef.current = setTimeout(() => {
          resumeTimerRef.current = null;
          setResumeSplash(false);
        }, RESUME_SPLASH_MS);
      }
    });
    return () => {
      subscription.remove();
      if (resumeTimerRef.current !== null) {
        clearTimeout(resumeTimerRef.current);
      }
    };
  }, []);

  return resumeSplash;
}