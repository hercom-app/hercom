import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  type ReactNode,
} from "react";
import {
  HERCOM_COLORS,
  LIGHT_COLORS,
  type AppColorScheme,
  type ThemeColors,
} from "../constants/theme";

const EMPTY_GLOW = {
  shadowColor: "transparent",
  shadowOpacity: 0,
  shadowRadius: 0,
  shadowOffset: { width: 0, height: 0 },
  elevation: 0,
} as const;

type ThemeContextValue = {
  scheme: AppColorScheme;
  colors: ThemeColors;
  border: string;
  borderSoft: string;
  gridLine: string;
  glow: typeof EMPTY_GLOW;
  setScheme: (scheme: AppColorScheme) => Promise<void>;
  toggleScheme: () => Promise<void>;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

const LIGHT_VALUE: ThemeContextValue = {
  scheme: "light",
  colors: LIGHT_COLORS,
  border: HERCOM_COLORS.border,
  borderSoft: HERCOM_COLORS.border,
  gridLine: "transparent",
  glow: EMPTY_GLOW,
  setScheme: async () => undefined,
  toggleScheme: async () => undefined,
};

export function ThemeProvider({ children }: { children: ReactNode }) {
  const setScheme = useCallback(async (_scheme: AppColorScheme) => undefined, []);
  const toggleScheme = useCallback(async () => undefined, []);
  const value = useMemo(
    (): ThemeContextValue => ({
      ...LIGHT_VALUE,
      setScheme,
      toggleScheme,
    }),
    [setScheme, toggleScheme],
  );

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
}

export function useAppTheme(): ThemeContextValue {
  const context = useContext(ThemeContext);
  if (context === null) {
    return LIGHT_VALUE;
  }
  return context;
}
