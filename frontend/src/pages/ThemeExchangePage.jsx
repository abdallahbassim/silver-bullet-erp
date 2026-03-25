import React, { useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useTheme } from "../theme.jsx";
import {
  applyGradientForMode,
  applyThemeCustomForMode,
  exportThemeProfile,
  getThemeCustom,
  importThemeProfile,
  saveGradientCustom,
} from "../themeCustom";

export default function ThemeExchangePage() {
  const { t } = useTranslation();
  const { theme } = useTheme();
  const fileRef = useRef(null);
  const [allThemes, setAllThemes] = useState(getThemeCustom());
  const [mode, setMode] = useState(theme);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const gradient = useMemo(() => {
    return allThemes.gradients?.[mode] || { enabled: false, color1: "#2563eb", color2: "#0ea5e9" };
  }, [allThemes, mode]);

  function applyGradientSettings(nextGradient) {
    const updated = saveGradientCustom(mode, nextGradient);
    setAllThemes(updated);
    applyGradientForMode(mode, updated.gradients?.[mode]);
    setError("");
    setMessage(t("gradientApplied"));
  }

  function downloadTheme() {
    try {
      const content = exportThemeProfile();
      const blob = new Blob([content], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `erp-theme-${mode}.json`;
      a.click();
      URL.revokeObjectURL(url);
      setError("");
      setMessage(t("themeExported"));
    } catch (err) {
      setError(err.message);
      setMessage("");
    }
  }

  function triggerImport() {
    fileRef.current?.click();
  }

  async function onImportFile(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const raw = await file.text();
      const imported = importThemeProfile(raw);
      setAllThemes(imported);
      applyThemeCustomForMode(mode, imported[mode] || imported.light);
      applyGradientForMode(mode, imported.gradients?.[mode]);
      setError("");
      setMessage(t("themeImported"));
    } catch (err) {
      setError(t("themeImportFailed"));
      setMessage("");
    } finally {
      e.target.value = "";
    }
  }

  return (
    <div className="panel">
      <div className="header-row">
        <h3>{t("themeExchange")}</h3>
        <select value={mode} onChange={(e) => setMode(e.target.value)}>
          <option value="light">{t("lightMode")}</option>
          <option value="dark">{t("darkMode")}</option>
        </select>
      </div>

      <p style={{ color: "var(--muted-text)" }}>{t("themeExchangeHelp")}</p>

      <div className="grid-two" style={{ marginTop: 16 }}>
        <div className="search-item">
          <div><b>{t("gradientTheme")}</b></div>
          <label className="header-row" style={{ marginTop: 10, gap: 8 }}>
            <input
              type="checkbox"
              checked={!!gradient.enabled}
              onChange={(e) => applyGradientSettings({ ...gradient, enabled: e.target.checked })}
            />
            <span>{t("enableGradient")}</span>
          </label>

          <div className="header-row" style={{ marginTop: 12 }}>
            <div>
              <div style={{ fontSize: 12, color: "var(--muted-text)" }}>{t("gradientColor1")}</div>
              <input
                type="color"
                value={gradient.color1}
                onChange={(e) => applyGradientSettings({ ...gradient, color1: e.target.value })}
                style={{ width: 70, height: 44, padding: 2 }}
              />
            </div>
            <div>
              <div style={{ fontSize: 12, color: "var(--muted-text)" }}>{t("gradientColor2")}</div>
              <input
                type="color"
                value={gradient.color2}
                onChange={(e) => applyGradientSettings({ ...gradient, color2: e.target.value })}
                style={{ width: 70, height: 44, padding: 2 }}
              />
            </div>
          </div>

          <div
            style={{
              marginTop: 14,
              height: 72,
              borderRadius: 16,
              border: "1px solid var(--border)",
              background: gradient.enabled ? `linear-gradient(135deg, ${gradient.color1}, ${gradient.color2})` : "var(--panel-bg)",
            }}
          />
        </div>

        <div className="search-item">
          <div><b>{t("themeImportExport")}</b></div>
          <p style={{ color: "var(--muted-text)", marginTop: 8 }}>{t("themeImportExportHelp")}</p>
          <div className="header-row" style={{ marginTop: 12 }}>
            <button className="primary-btn" onClick={downloadTheme}>{t("exportThemeJson")}</button>
            <button className="secondary-btn" onClick={triggerImport}>{t("importThemeJson")}</button>
            <input
              ref={fileRef}
              type="file"
              accept="application/json,.json"
              onChange={onImportFile}
              style={{ display: "none" }}
            />
          </div>
        </div>
      </div>

      {error && <div className="error-text">{error}</div>}
      {message && <div className="success-text">{message}</div>}
    </div>
  );
}
