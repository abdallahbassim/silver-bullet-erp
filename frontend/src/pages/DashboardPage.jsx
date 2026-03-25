import React, { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
} from "recharts";
import { apiFetch } from "../api";
import DataTable from "../components/DataTable";

function Card({ title, value }) {
  return (
    <div className="kpi-card">
      <div style={{ fontSize: 14, color: "var(--muted-text)", marginBottom: 8 }}>{title}</div>
      <div style={{ fontSize: 28, fontWeight: 700 }}>{value}</div>
    </div>
  );
}

export default function DashboardPage() {
  const { t } = useTranslation();
  const [summary, setSummary] = useState(null);
  const [error, setError] = useState("");
  const [enabledWidgets, setEnabledWidgets] = useState([]);

  useEffect(() => {
    const saved = localStorage.getItem("erp_dashboard_widgets");
    setEnabledWidgets(saved ? JSON.parse(saved) : []);
    apiFetch("/dashboard/summary")
      .then(setSummary)
      .catch((err) => setError(err.message || "Failed to load dashboard"));
  }, []);

  const has = (k) => enabledWidgets.length === 0 || enabledWidgets.includes(k);

  const mixData = summary ? [
    { name: t("sales"), value: summary.sales_total || 0 },
    { name: t("purchases"), value: summary.purchases_total || 0 },
    { name: t("expenses"), value: summary.expense_total || 0 },
    { name: t("payroll"), value: summary.payroll_total || 0 },
  ] : [];

  const balanceData = summary ? [
    { name: t("customers"), value: summary.customer_balance || 0 },
    { name: t("suppliers"), value: summary.supplier_balance || 0 },
  ] : [];

  return (
    <>
      {error && <div className="error-text">{error}</div>}

      <div className="kpi-grid">
        {has("salesTotal") && <Card title={t("salesTotal")} value={summary ? `${summary.sales_total}` : "..."} />}
        {has("purchaseTotal") && <Card title={t("purchaseTotal")} value={summary ? `${summary.purchases_total}` : "..."} />}
        {has("grossProfitEstimate") && <Card title={t("grossProfitEstimate")} value={summary ? `${summary.gross_profit_estimate}` : "..."} />}
        {has("stockValueEstimate") && <Card title={t("stockValueEstimate")} value={summary ? `${summary.stock_value_estimate}` : "..."} />}
        {has("customerBalance") && <Card title={t("customerBalance")} value={summary ? `${summary.customer_balance}` : "..."} />}
        {has("stockQuantity") && <Card title={t("stockQuantity")} value={summary ? `${summary.stock_quantity}` : "..."} />}
      </div>

      <div className="grid-two">
        <div className="panel">
          <div className="header-row">
            <h3>{t("analytics")}</h3>
          </div>
          <div style={{ width: "100%", height: 320 }}>
            <ResponsiveContainer>
              <BarChart data={mixData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="value" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="panel">
          <div className="header-row">
            <h3>{t("balanceOverview")}</h3>
          </div>
          <div style={{ width: "100%", height: 320 }}>
            <ResponsiveContainer>
              <PieChart>
                <Pie data={balanceData} dataKey="value" nameKey="name" outerRadius={110} label />
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="grid-two">
        <div className="panel">
          <h3>{t("salesTrend")}</h3>
          <div style={{ width: "100%", height: 280 }}>
            <ResponsiveContainer>
              <LineChart data={summary?.sales_series || []}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="label" />
                <YAxis />
                <Tooltip />
                <Line type="monotone" dataKey="value" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="panel">
          <h3>{t("purchasesTrend")}</h3>
          <div style={{ width: "100%", height: 280 }}>
            <ResponsiveContainer>
              <LineChart data={summary?.purchases_series || []}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="label" />
                <YAxis />
                <Tooltip />
                <Line type="monotone" dataKey="value" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="grid-two">
        {has("lowStockAlerts") && (
          <div className="panel">
            <div className="header-row">
              <h3>{t("lowStockAlerts")}</h3>
            </div>
            <DataTable
              columns={[
                { key: "part_number", label: t("partNumber") },
                { key: "product_name", label: t("name") },
                { key: "warehouse_name", label: t("warehouse") },
                { key: "quantity", label: t("quantity") },
              ]}
              rows={summary?.low_stock || []}
            />
          </div>
        )}

        {has("reorderSuggestions") && (
          <div className="panel">
            <div className="header-row">
              <h3>{t("reorderSuggestions")}</h3>
            </div>
            <DataTable
              columns={[
                { key: "part_number", label: t("partNumber") },
                { key: "product_name", label: t("name") },
                { key: "current_total_qty", label: t("currentStock") },
                { key: "suggested_reorder_qty", label: t("suggestedReorder") },
              ]}
              rows={summary?.reorder_suggestions || []}
            />
          </div>
        )}
      </div>

      {has("topProducts") && (
        <div className="panel">
          <div className="header-row">
            <h3>{t("topProducts")}</h3>
          </div>
          <DataTable
            columns={[
              { key: "part_number", label: t("partNumber") },
              { key: "product_name", label: t("name") },
              { key: "current_stock", label: t("currentStock") },
            ]}
            rows={summary?.top_products || []}
          />
        </div>
      )}
    </>
  );
}
