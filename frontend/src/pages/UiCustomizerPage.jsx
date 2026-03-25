import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { applyThemeCustomForMode, getThemeCustom, resetThemeCustom, saveThemeCustom, themeColorFields, isHexColor } from "../themeCustom";
import { useTheme } from "../theme.jsx";

export default function UiCustomizerPage() {
  const { t } = useTranslation();
  const { theme } = useTheme();
  const [allThemes, setAllThemes] = useState(getThemeCustom());
  const [mode, setMode] = useState(theme);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    setMode(theme);
  }, [theme]);

  useEffect(() => {
    const current = allThemes[mode] || {};
    applyThemeCustomForMode(mode, current);
  }, [mode]);

  function updateField(key, value) {
    setAllThemes((prev) => ({
      ...prev,
      [mode]: {
        ...(prev[mode] || {}),
        [key]: value,
      },
    }));
  }

  function applyNow() {
    const form = allThemes[mode] || {};
    const bad = Object.entries(form).find(([, value]) => !isHexColor(value));
    if (bad) {
      setError(`${t("invalidHexFor")} ${bad[0]}`);
      setMessage("");
      return;
    }
    const saved = saveThemeCustom(mode, form);
    setAllThemes(saved);
    setError("");
    setMessage(t("themeSaved"));
  }

  function resetAll() {
    const saved = resetThemeCustom(mode);
    setAllThemes(saved);
    setError("");
    setMessage(t("themeReset"));
  }

  const form = allThemes[mode] || {};

  return (
    <div className="panel">
      <div className="header-row">
        <h3>{t("uiCustomizer")}</h3>
        <select value={mode} onChange={(e) => setMode(e.target.value)}>
          <option value="light">{t("lightMode")}</option>
          <option value="dark">{t("darkMode")}</option>
        </select>
      </div>
      <p style={{ color: "var(--muted-text)" }}>{t("uiCustomizerHelp")}</p>

      <div className="grid-two" style={{ marginTop: 16 }}>
        {themeColorFields().map(([key, labelKey]) => (
          <div key={key} className="search-item">
            <div style={{ marginBottom: 8 }}><b>{t(labelKey)}</b></div>
            <div className="header-row">
              <input
                value={form[key] || ""}
                onChange={(e) => updateField(key, e.target.value)}
                placeholder="#000000"
              />
              <input
                type="color"
                value={isHexColor(form[key]) ? form[key] : "#000000"}
                onChange={(e) => updateField(key, e.target.value)}
                style={{ width: 64, height: 40, padding: 2 }}
              />
            </div>
            <div style={{ fontSize: 12, color: "var(--muted-text)", marginTop: 6 }}>{form[key]}</div>
          </div>
        ))}
      </div>

      <div className="header-row" style={{ marginTop: 16 }}>
        <button className="primary-btn" onClick={applyNow}>{t("applyThemeColors")}</button>
        <button className="secondary-btn" onClick={resetAll}>{t("resetThemeColors")}</button>
      </div>

      {error && <div className="error-text">{error}</div>}
      {message && <div className="success-text">{message}</div>}
    </div>
  );
}
