import React, { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useTheme } from "../theme.jsx";
import { getThemeCustom, saveThemeCustom, applyThemeCustomForMode } from "../themeCustom";
import { deleteCustomPreset, getActivePreset, getAllPresets, saveCustomPreset, setActivePreset } from "../themePresets";

export default function ThemePresetsPage() {
  const { t } = useTranslation();
  const { theme, setTheme } = useTheme();
  const [customName, setCustomName] = useState("");
  const [message, setMessage] = useState("");
  const [active, setActive] = useState(getActivePreset());
  const [version, setVersion] = useState(0);

  const presets = useMemo(() => getAllPresets(), [version]);

  function applyPreset(preset) {
    saveThemeCustom(preset.mode, preset.values);
    applyThemeCustomForMode(preset.mode, preset.values);
    setTheme(preset.mode);
    setActivePreset(preset.name);
    setActive(preset.name);
    setMessage(t("presetApplied"));
  }

  function saveCurrentAsPreset() {
    const name = customName.trim();
    if (!name) {
      setMessage(t("presetNameRequired"));
      return;
    }
    const current = getThemeCustom();
    saveCustomPreset({
      name,
      mode: theme,
      values: current[theme] || current.light,
    });
    setCustomName("");
    setVersion((v) => v + 1);
    setMessage(t("presetSaved"));
  }

  function removePreset(name) {
    deleteCustomPreset(name);
    if (active === name) {
      setActivePreset("");
      setActive("");
    }
    setVersion((v) => v + 1);
    setMessage(t("presetDeleted"));
  }

  return (
    <div className="panel">
      <h3>{t("themePresets")}</h3>
      <p style={{ color: "var(--muted-text)" }}>{t("themePresetsHelp")}</p>

      <div className="header-row" style={{ marginTop: 12 }}>
        <input
          value={customName}
          onChange={(e) => setCustomName(e.target.value)}
          placeholder={t("presetName")}
        />
        <button className="primary-btn" onClick={saveCurrentAsPreset}>{t("saveCurrentPreset")}</button>
      </div>

      <div className="grid-two" style={{ marginTop: 16 }}>
        {presets.map((preset) => {
          const isBuiltIn = ["Ocean Light", "Midnight Blue", "Emerald ERP", "Graphite Dark"].includes(preset.name);
          return (
            <div key={preset.name} className="search-item">
              <div className="header-row">
                <div>
                  <b>{preset.name}</b>
                  <div style={{ color: "var(--muted-text)", fontSize: 12 }}>{preset.mode}</div>
                </div>
                {active === preset.name ? <span className="success-text">{t("active")}</span> : null}
              </div>

              <div className="header-row" style={{ marginTop: 10, gap: 8, flexWrap: "wrap" }}>
                {Object.values(preset.values).slice(0, 6).map((color, idx) => (
                  <div key={idx} style={{ width: 24, height: 24, borderRadius: 8, background: color, border: "1px solid var(--border)" }} />
                ))}
              </div>

              <div className="header-row" style={{ marginTop: 12 }}>
                <button className="primary-btn" onClick={() => applyPreset(preset)}>{t("apply")}</button>
                {!isBuiltIn && <button className="secondary-btn" onClick={() => removePreset(preset.name)}>{t("delete")}</button>}
              </div>
            </div>
          );
        })}
      </div>

      {message && <div className="success-text" style={{ marginTop: 12 }}>{message}</div>}
    </div>
  );
}
