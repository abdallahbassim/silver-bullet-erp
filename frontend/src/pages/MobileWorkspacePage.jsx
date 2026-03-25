import React, { useEffect, useState } from "react";
import { apiFetch } from "../api";
import { useTranslation } from "react-i18next";

function Card({ title, value }) {
  return (
    <div className="mobile-card">
      <div className="mobile-card-title">{title}</div>
      <div className="mobile-card-value">{value}</div>
    </div>
  );
}

export default function MobileWorkspacePage() {
  const { t } = useTranslation();
  const [summary, setSummary] = useState(null);
  const [stock, setStock] = useState([]);
  const [sales, setSales] = useState([]);
  const [error, setError] = useState("");

  function loadAll() {
    Promise.all([
      apiFetch("/mobile-workspace/summary"),
      apiFetch("/mobile-workspace/quick-stock"),
      apiFetch("/mobile-workspace/recent-sales"),
    ])
      .then(([s, st, rs]) => {
        setSummary(s);
        setStock(st || []);
        setSales(rs || []);
      })
      .catch((err) => setError(err.message));
  }

  useEffect(() => { loadAll(); }, []);

  return (
    <div className="mobile-workspace">
      {error && <div className="error-text">{error}</div>}

      <div className="panel">
        <div className="header-row mobile-stack">
          <h3>{t("mobileWorkspace")}</h3>
          <div className="mobile-actions">
            {(summary?.quick_actions || []).map((a) => (
              <button key={a.key} className="primary-btn mobile-action-btn">{a.label}</button>
            ))}
          </div>
        </div>
      </div>

      <div className="mobile-grid">
        <Card title={t("products")} value={summary?.products_count ?? 0} />
        <Card title={t("warehouses")} value={summary?.warehouses_count ?? 0} />
        <Card title={t("lowStock")} value={summary?.low_stock_items ?? 0} />
        <Card title={t("pendingTransfers")} value={summary?.pending_transfers ?? 0} />
      </div>

      <div className="panel">
        <h3>{t("recentSales")}</h3>
        <div className="mobile-list">
          {sales.map((s) => (
            <div key={s.id} className="mobile-row">
              <div>
                <b>#{s.id}</b>
                <div className="mobile-muted">{s.payment_status}</div>
              </div>
              <div>{s.total_amount}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="panel">
        <h3>{t("quickStockView")}</h3>
        <div className="mobile-list">
          {stock.map((s, idx) => (
            <div key={`${s.product_id}-${s.warehouse_id}-${idx}`} className="mobile-row">
              <div>
                <b>{s.part_number}</b>
                <div className="mobile-muted">{s.warehouse_name}</div>
              </div>
              <div>{s.quantity}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
