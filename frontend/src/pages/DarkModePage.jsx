import React, { useEffect, useState } from "react";
import { useTheme } from "../theme.jsx";
import { useTranslation } from "react-i18next";
import { apiFetch } from "../api";

export default function DarkModePage() {
  const { theme, toggleTheme } = useTheme();
  const { t } = useTranslation();
  const [summary, setSummary] = useState(null);

  useEffect(() => {
    apiFetch("/dashboard/summary").then(setSummary).catch(() => {});
  }, []);

  return (
    <>
      <div className="panel">
        <div className="header-row">
          <h3>{t("fullDarkMode")}</h3>
          <button className="primary-btn" onClick={toggleTheme}>
            {theme === "light" ? t("switchToDark") : t("switchToLight")}
          </button>
        </div>
        <p style={{ color: "var(--muted-text)" }}>{t("fullDarkModeHelp")}</p>
      </div>

      <div className="kpi-grid">
        <div className="kpi-card">
          <div>{t("themeMode")}</div>
          <strong>{theme}</strong>
        </div>
        <div className="kpi-card">
          <div>{t("salesTotal")}</div>
          <strong>{summary ? summary.sales_total : "..."}</strong>
        </div>
        <div className="kpi-card">
          <div>{t("purchaseTotal")}</div>
          <strong>{summary ? summary.purchases_total : "..."}</strong>
        </div>
        <div className="kpi-card">
          <div>{t("stockQuantity")}</div>
          <strong>{summary ? summary.stock_quantity : "..."}</strong>
        </div>
      </div>

      <div className="grid-two">
        <div className="panel">
          <h3>{t("darkModeChecklist")}</h3>
          <div className="table-placeholder">
            <div>• {t("darkModePanels")}</div>
            <div>• {t("darkModeCards")}</div>
            <div>• {t("darkModeForms")}</div>
            <div>• {t("darkModeButtons")}</div>
            <div>• {t("darkModeBorders")}</div>
            <div>• {t("darkModeTables")}</div>
          </div>
        </div>

        <div className="panel">
          <h3>{t("darkModePreview")}</h3>
          <div className="search-item" style={{ marginBottom: 10 }}>
            <div><b>{t("primaryColor")}</b></div>
            <button className="primary-btn" style={{ marginTop: 8 }}>{t("applyThemeColors")}</button>
          </div>
          <div className="search-item" style={{ marginBottom: 10 }}>
            <div><b>{t("secondaryColor")}</b></div>
            <button className="secondary-btn" style={{ marginTop: 8 }}>{t("resetThemeColors")}</button>
          </div>
          <div className="success-text">{t("themeSaved")}</div>
          <div className="error-text">{t("sampleErrorText")}</div>
        </div>
      </div>
    </>
  );
}
