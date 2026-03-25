import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { apiFetch } from "./api";
import { applyGradientForMode, applyThemeCustomForMode, getThemeCustom } from "./themeCustom";

const ThemeContext = createContext(null);

export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(() => localStorage.getItem("erp_theme") || "light");

  useEffect(() => {
    localStorage.setItem("erp_theme", theme);
    document.documentElement.setAttribute("data-theme", theme);
    document.body.setAttribute("data-theme", theme);
    const custom = getThemeCustom();
    applyThemeCustomForMode(theme, custom[theme] || custom.light);
  }, [theme]);


  useEffect(() => {
    apiFetch("/user-theme/me")
      .then((saved) => {
        if (saved && saved.theme_data) {
          localStorage.setItem("erp_theme_custom", JSON.stringify(saved.theme_data));
          if (saved.active_preset) {
            localStorage.setItem("erp_active_theme_preset", saved.active_preset);
          }
          if (saved.theme_mode) {
            setTheme(saved.theme_mode);
          }
        }
      })
      .catch(() => {})
      .finally(() => setThemeLoaded(true));
  }, []);

  const value = useMemo(() => ({
    theme,
    toggleTheme: () => setTheme((prev) => (prev === "light" ? "dark" : "light")),
    setTheme,
  }), [theme]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme must be used inside ThemeProvider");
  return ctx;
}
