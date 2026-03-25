import React, { useEffect, useState } from "react";
import { getToken, apiFetch } from "../api";
import { useTranslation } from "react-i18next";

export default function ScopedExportsPage() {
  const { t } = useTranslation();
  const [access, setAccess] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    apiFetch("/scope-enforcement/my-access")
      .then(setAccess)
      .catch((err) => setError(err.message));
  }, []);

  async function download(path, filename) {
    try {
      setError("");
      const response = await fetch(`http://127.0.0.1:8000${path}`, {
        headers: { Authorization: `Bearer ${getToken()}` },
      });
      if (!response.ok) throw new Error("Export failed");
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <>
      <div className="panel">
        <h3>{t("scopedExports")}</h3>
        <p style={{ color: "var(--muted-text)" }}>{t("scopedExportsHelp")}</p>
        <div className="header-row" style={{ flexWrap: "wrap", marginTop: 12 }}>
          <button className="primary-btn" onClick={() => download("/scoped-exports/sales.xlsx", "scoped_sales.xlsx")}>{t("export")} {t("sales")}</button>
          <button className="primary-btn" onClick={() => download("/scoped-exports/purchases.xlsx", "scoped_purchases.xlsx")}>{t("export")} {t("purchases")}</button>
          <button className="primary-btn" onClick={() => download("/scoped-exports/stock.xlsx", "scoped_stock.xlsx")}>{t("export")} {t("stock")}</button>
        </div>
        {error && <div className="error-text">{error}</div>}
      </div>

      <div className="panel">
        <h3>{t("currentAccessibleWarehouses")}</h3>
        {access?.accessible_warehouses?.length ? (
          <div className="table-placeholder">
            {access.accessible_warehouses.map((w) => (
              <div key={w.warehouse_id} style={{ marginBottom: 8 }}>
                <b>{w.warehouse_name}</b> — {t("company")}: {String(w.company_id)} / {t("branch")}: {String(w.branch_id)}
              </div>
            ))}
          </div>
        ) : (
          <div className="table-placeholder">{t("noData")}</div>
        )}
      </div>
    </>
  );
}
