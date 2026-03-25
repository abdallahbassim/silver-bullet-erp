import React, { useEffect, useState } from "react";
import { apiFetch } from "../api";

export default function AdvancedDashboardPage() {
  const [data, setData] = useState({});
  const [err, setErr] = useState("");

  useEffect(() => {
    apiFetch("/advanced-dashboard/kpis")
      .then(setData)
      .catch(e => setErr(e.message));
  }, []);

  return (
    <>
      <div className="kpi-grid">
        <div className="kpi-card"><div>Sales</div><strong>{data.total_sales || 0}</strong></div>
        <div className="kpi-card"><div>Purchases</div><strong>{data.total_purchases || 0}</strong></div>
        <div className="kpi-card"><div>Profit</div><strong>{data.profit_estimate || 0}</strong></div>
        <div className="kpi-card"><div>Inventory</div><strong>{data.inventory_value || 0}</strong></div>
        <div className="kpi-card"><div>Products</div><strong>{data.products_count || 0}</strong></div>
      </div>
      {err && <div className="error-text">{err}</div>}
    </>
  );
}
