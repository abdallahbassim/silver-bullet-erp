import React, { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";

const ALL_WIDGETS = [
  { key: "salesTotal", label: "salesTotal" },
  { key: "purchaseTotal", label: "purchaseTotal" },
  { key: "grossProfitEstimate", label: "grossProfitEstimate" },
  { key: "stockValueEstimate", label: "stockValueEstimate" },
  { key: "customerBalance", label: "customerBalance" },
  { key: "stockQuantity", label: "stockQuantity" },
  { key: "topProducts", label: "topProducts" },
  { key: "lowStockAlerts", label: "lowStockAlerts" },
  { key: "reorderSuggestions", label: "reorderSuggestions" },
];

export default function WorkspacePage() {
  const { t } = useTranslation();
  const [widgets, setWidgets] = useState(() => {
    const saved = localStorage.getItem("erp_dashboard_widgets");
    return saved ? JSON.parse(saved) : ALL_WIDGETS.map((w) => w.key);
  });

  useEffect(() => {
    localStorage.setItem("erp_dashboard_widgets", JSON.stringify(widgets));
  }, [widgets]);

  function moveItem(index, direction) {
    const newIndex = index + direction;
    if (newIndex < 0 || newIndex >= widgets.length) return;
    const copy = [...widgets];
    [copy[index], copy[newIndex]] = [copy[newIndex], copy[index]];
    setWidgets(copy);
  }

  function toggleWidget(key) {
    if (widgets.includes(key)) {
      setWidgets(widgets.filter((x) => x !== key));
    } else {
      setWidgets([...widgets, key]);
    }
  }

  const selected = useMemo(() => ALL_WIDGETS.filter((w) => widgets.includes(w.key)), [widgets]);

  return (
    <div className="panel">
      <h3>{t("workspaceCustomization")}</h3>
      <p>{t("workspaceCustomizationHelp")}</p>

      <div className="grid-two" style={{ marginTop: 16 }}>
        <div className="panel">
          <h4>{t("enabledWidgets")}</h4>
          <div style={{ display: "grid", gap: 10 }}>
            {selected.map((item, index) => (
              <div key={item.key} className="search-item">
                <div><b>{t(item.label)}</b></div>
                <div className="header-row" style={{ marginTop: 8 }}>
                  <button className="secondary-btn" onClick={() => moveItem(index, -1)}>{t("moveUp")}</button>
                  <button className="secondary-btn" onClick={() => moveItem(index, 1)}>{t("moveDown")}</button>
                  <button className="secondary-btn" onClick={() => toggleWidget(item.key)}>{t("hide")}</button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="panel">
          <h4>{t("availableWidgets")}</h4>
          <div style={{ display: "grid", gap: 10 }}>
            {ALL_WIDGETS.filter((w) => !widgets.includes(w.key)).map((item) => (
              <div key={item.key} className="search-item">
                <div><b>{t(item.label)}</b></div>
                <div className="header-row" style={{ marginTop: 8 }}>
                  <button className="primary-btn" onClick={() => toggleWidget(item.key)}>{t("show")}</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
