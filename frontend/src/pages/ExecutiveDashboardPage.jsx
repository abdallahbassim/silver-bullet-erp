import React, { useEffect, useState } from "react";
import { apiFetch } from "../api";

function Card({ title, value, sub }) {
  return (
    <div className="kpi-card">
      <div>{title}</div>
      <strong>{value}</strong>
      {sub ? <div className="mobile-muted" style={{ marginTop: 6 }}>{sub}</div> : null}
    </div>
  );
}

export default function ExecutiveDashboardPage() {
  const [data, setData] = useState(null);
  const [err, setErr] = useState("");

  useEffect(() => {
    apiFetch("/executive-dashboard/summary")
      .then(setData)
      .catch(e => setErr(e.message));
  }, []);

  if (err) return <div className="error-text">{err}</div>;
  if (!data) return <div className="panel">Loading...</div>;

  return (
    <>
      <div className="panel">
        <h2>Executive Dashboard</h2>
        <div className="mobile-muted">High-level business KPIs across sales, purchasing, stock, CRM, service, and dispatch.</div>
      </div>

      <div className="kpi-grid">
        <Card title="Sales Total" value={data.sales.total || 0} sub={`Orders: ${data.sales.count || 0}`} />
        <Card title="Purchases Total" value={data.purchases.total || 0} sub={`Orders: ${data.purchases.count || 0}`} />
        <Card title="Expenses Total" value={data.expenses.total || 0} sub={`Entries: ${data.expenses.count || 0}`} />
        <Card title="Profit Estimate" value={data.profit_estimate || 0} />
      </div>

      <div className="kpi-grid">
        <Card title="Products" value={data.stock.product_count || 0} sub={`Low stock: ${data.stock.low_stock_count || 0}`} />
        <Card title="Stock Movements" value={data.stock.movement_count || 0} />
        <Card title="Customers" value={data.crm.customer_count || 0} />
        <Card title="Suppliers" value={data.crm.supplier_count || 0} />
      </div>

      <div className="kpi-grid">
        <Card title="Service Orders" value={data.service.orders_count || 0} sub={`Open: ${data.service.open_count || 0} | In Progress: ${data.service.in_progress_count || 0}`} />
        <Card title="Service Completed" value={data.service.completed_count || 0} sub={`Estimated: ${data.service.estimated_total || 0}`} />
        <Card title="Dispatches" value={data.dispatch.count || 0} sub={`Planned: ${data.dispatch.planned_count || 0}`} />
        <Card title="Delivered" value={data.dispatch.delivered_count || 0} sub={`In Transit: ${data.dispatch.in_transit_count || 0}`} />
      </div>

      <div className="panel">
        <h3>Executive Summary Notes</h3>
        <div className="search-item">
          <div className="mobile-muted">
            This dashboard is designed for owners and managers to quickly track operational health.
            It aggregates totals from existing modules without replacing detailed reports.
          </div>
        </div>
      </div>
    </>
  );
}
