import React, { useEffect, useState } from "react";
import { useTheme } from "../theme.jsx";
import { useTranslation } from "react-i18next";
import { getActivePreset, getAllPresets, setActivePreset } from "../themePresets";
import { applyThemeCustomForMode } from "../themeCustom";

export default function ThemeProfilePage() {
  const { t } = useTranslation();
  const { theme, setTheme } = useTheme();
  const [active, setActive] = useState(getActivePreset());
  const [presets, setPresets] = useState([]);

  useEffect(() => {
    setPresets(getAllPresets());
  }, []);

  function selectProfile(name) {
    const preset = presets.find((p) => p.name === name);
    if (!preset) return;
    setActivePreset(name);
    setActive(name);
    setTheme(preset.mode);
    applyThemeCustomForMode(preset.mode, preset.values);
  }

  return (
    <div className="panel">
      <h3>{t("themeProfile")}</h3>
      <p style={{ color: "var(--muted-text)" }}>{t("themeProfileHelp")}</p>

      <div className="table-placeholder">
        <div><b>{t("themeMode")}:</b> {theme}</div>
        <div><b>{t("activePreset")}:</b> {active || "-"}</div>
      </div>

      <div className="form-grid" style={{ marginTop: 16 }}>
        <select value={active} onChange={(e) => selectProfile(e.target.value)}>
          <option value="">{t("selectPreset")}</option>
          {presets.map((preset) => (
            <option key={preset.name} value={preset.name}>
              {preset.name} ({preset.mode})
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
