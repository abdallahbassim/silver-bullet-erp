import React, { useEffect, useState } from "react";
import { apiFetch } from "../api";
import { useTheme } from "../theme.jsx";
import { useTranslation } from "react-i18next";

export default function UserThemePage() {
  const { t } = useTranslation();
  const { theme } = useTheme();
  const [saved, setSaved] = useState(null);
  const [message, setMessage] = useState("");

  function loadSaved() {
    apiFetch("/user-theme/me")
      .then(setSaved)
      .catch(() => {});
  }

  useEffect(() => {
    loadSaved();
  }, []);

  async function saveNow() {
    try {
      const themeData = JSON.parse(localStorage.getItem("erp_theme_custom") || "{}");
      const activePreset = localStorage.getItem("erp_active_theme_preset") || null;
      await apiFetch("/user-theme/me", {
        method: "POST",
        body: JSON.stringify({
          theme_mode: theme,
          active_preset: activePreset,
          theme_data: themeData,
        }),
      });
      setMessage(t("userThemeSaved"));
      loadSaved();
    } catch {
      setMessage(t("userThemeSaveFailed"));
    }
  }

  return (
    <div className="panel">
      <div className="header-row">
        <h3>{t("userThemeSync")}</h3>
        <button className="primary-btn" onClick={saveNow}>{t("saveToAccount")}</button>
      </div>

      <p style={{ color: "var(--muted-text)" }}>{t("userThemeSyncHelp")}</p>

      <div className="table-placeholder" style={{ marginTop: 12 }}>
        <div><b>{t("themeMode")}:</b> {saved?.theme_mode || theme}</div>
        <div><b>{t("activePreset")}:</b> {saved?.active_preset || "-"}</div>
        <div><b>{t("backendThemeSync")}:</b> {saved ? t("enabled") : t("notSavedYet")}</div>
      </div>

      {message && <div className="success-text" style={{ marginTop: 12 }}>{message}</div>}
    </div>
  );
}
