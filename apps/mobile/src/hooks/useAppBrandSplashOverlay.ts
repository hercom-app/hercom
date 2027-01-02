import { useEffect, useRef, useState } from "react";
import { AppState, type AppStateStatus } from "react-native";
import { useConvexAuth } from "convex/react";
import { shouldSuppressResumeBrandSplash } from "../lib/suppressResumeBrandSplash";

/** Breve splash de marca al volver del segundo plano (no hay splash nativo otra vez). */
const RESUME_SPLASH_MS = 550;

/**
 * Cuándo mostrar el splash de marca encima del árbol de la app:
 * auth cargando/refrescando o reapertura desde background.
 */
export function useAppBrandSplashOverlay(): boolean {
  const { isLoading, isRefreshing, isAuthenticated } = useConvexAuth();
  const [resumeSplash, setResumeSplash] = useState(false);
  const appStateRef = useRef<AppStateStatus>(AppState.currentState);
  const resumeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hadSessionRef = useRef(false);
  const isAuthenticatedRef = useRef(isAuthenticated);
  if (isAuthenticated) {
    hadSessionRef.current = true;
  }
  useEffect(() => {
    isAuthenticatedRef.current = isAuthenticated;
  }, [isAuthenticated]);

  useEffect(() => {
    const subscription = AppState.addEventListener("change", (next) => {
      const previous = appStateRef.current;
      appStateRef.current = next;
      // Solo al volver del segundo plano real (no modales / inactive del SO).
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

  const authBootSplash = isLoading || (isRefreshing && !hadSessionRef.current);
  return authBootSplash || resumeSplash;
}