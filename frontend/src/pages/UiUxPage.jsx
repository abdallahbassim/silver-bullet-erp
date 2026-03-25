import React from "react";
import { useTranslation } from "react-i18next";
import { useTheme } from "../theme.jsx";

export default function UiUxPage() {
  const { t } = useTranslation();
  const { theme, toggleTheme } = useTheme();

  return (
    <div className="panel">
      <h3>{t("uiUxEnhancements")}</h3>
      <p>{t("uiUxEnhancementsHelp")}</p>

      <div className="grid-two" style={{ marginTop: 16 }}>
        <div className="search-item">
          <div><b>{t("themeMode")}</b></div>
          <div style={{ color: "var(--muted-text)", marginTop: 8 }}>{theme}</div>
          <button className="primary-btn" style={{ marginTop: 12 }} onClick={toggleTheme}>
            {theme === "light" ? t("darkMode") : t("lightMode")}
          </button>
        </div>

        <div className="search-item">
          <div><b>{t("workspaceCustomization")}</b></div>
          <div style={{ color: "var(--muted-text)", marginTop: 8 }}>{t("workspaceCustomizationHelp")}</div>
        </div>
      </div>
    </div>
  );
}
