import { createContext, useContext } from "react";

export type Theme = "light" | "dark" | "system";

/** localStorage key for the persisted theme choice (SPEC §2: persisted toggle). */
export const THEME_STORAGE_KEY = "salsabil-theme";

export interface ThemeContextValue {
  theme: Theme;
  /** The theme actually applied after resolving `system`. */
  resolvedTheme: "light" | "dark";
  setTheme: (theme: Theme) => void;
}

export const ThemeContext = createContext<ThemeContextValue>({
  theme: "system",
  resolvedTheme: "light",
  setTheme: () => {},
});

export function useTheme() {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error("useTheme harus dipakai di dalam <ThemeProvider>");
  }
  return context;
}
