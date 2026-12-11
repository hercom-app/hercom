import { useEffect, useRef, useState } from "react";
import { AppState, type AppStateStatus } from "react-native";
import { useConvexAuth } from "convex/react";
import { shouldSuppressResumeBrandSplash } from "../lib/suppressResumeBrandSplash";

/** Breve splash de marca al volver del segundo plano (no hay splash nativo otra vez). */
const RESUME_SPLASH_MS = 550;

/** Evita un salto al login si la sesión se lee muy rápido del SecureStore. */
const LOGIN_GATE_MS = 400;

/**
 * Cuándo mostrar el splash de marca encima del árbol de la app:
 * auth cargando/refrescando, reapertura desde background o transición a login.
 */
export function useAppBrandSplashOverlay(): boolean {
  const { isLoading, isRefreshing, isAuthenticated } = useConvexAuth();
  const [resumeSplash, setResumeSplash] = useState(false);
  const [loginGate, setLoginGate] = useState(true);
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

  useEffect(() => {
    if (isLoading) {
      setLoginGate(true);
      return;
    }
    if (isAuthenticated) {
      setLoginGate(false);
      return;
    }
    const timer = setTimeout(() => setLoginGate(false), LOGIN_GATE_MS);
    return () => clearTimeout(timer);
  }, [isAuthenticated, isLoading]);

  const authBootSplash = isLoading || (isRefreshing && !hadSessionRef.current);
  const loginTransitionSplash = loginGate && !isAuthenticated;
  return authBootSplash || loginTransitionSplash || resumeSplash;
}