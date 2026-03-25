import React, { useEffect, useState } from "react";
import { apiFetch, getToken } from "../api";
import DataTable from "../components/DataTable";
import { useTranslation } from "react-i18next";

export default function ReportsPage() {
  const { t } = useTranslation();
  const [profit, setProfit] = useState(null);
  const [products, setProducts] = useState([]);
  const [stockHistory, setStockHistory] = useState(null);
  const [customerAging, setCustomerAging] = useState([]);
  const [supplierAging, setSupplierAging] = useState([]);
  const [filters, setFilters] = useState({
    date_from: "",
    date_to: "",
    product_id: "",
  });
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    apiFetch("/products").then(setProducts).catch(() => {});
  }, []);

  async function loadProfit() {
    try {
      setError("");
      const qs = new URLSearchParams();
      if (filters.date_from) qs.set("date_from", filters.date_from);
      if (filters.date_to) qs.set("date_to", filters.date_to);
      const data = await apiFetch(`/reports/profit-report${qs.toString() ? "?" + qs.toString() : ""}`);
      setProfit(data);
    } catch (err) {
      setError(err.message);
    }
  }

  async function loadStockHistory() {
    try {
      setError("");
      if (!filters.product_id) throw new Error(t("selectProduct"));
      const qs = new URLSearchParams();
      if (filters.date_from) qs.set("date_from", filters.date_from);
      if (filters.date_to) qs.set("date_to", filters.date_to);
      const data = await apiFetch(`/reports/stock-history/${filters.product_id}${qs.toString() ? "?" + qs.toString() : ""}`);
      setStockHistory(data);
    } catch (err) {
      setError(err.message);
    }
  }

  async function loadAging() {
    try {
      setError("");
      const [c, s] = await Promise.all([
        apiFetch("/reports/customer-aging"),
        apiFetch("/reports/supplier-aging"),
      ]);
      setCustomerAging(c);
      setSupplierAging(s);
    } catch (err) {
      setError(err.message);
    }
  }

  async function exportFile(path, filename) {
    try {
      setError(""); setMessage("");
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
      setMessage(t("exportDone"));
    } catch (err) {
      setError(err.message);
    }
  }

  const qs = new URLSearchParams();
  if (filters.date_from) qs.set("date_from", filters.date_from);
  if (filters.date_to) qs.set("date_to", filters.date_to);
  if (filters.product_id) qs.set("product_id", filters.product_id);
  const qsStr = qs.toString() ? `?${qs.toString()}` : "";

  return (
    <>
      <div className="panel">
        <div className="form-grid">
          <input type="date" value={filters.date_from} onChange={(e) => setFilters({ ...filters, date_from: e.target.value })} />
          <input type="date" value={filters.date_to} onChange={(e) => setFilters({ ...filters, date_to: e.target.value })} />
          <select value={filters.product_id} onChange={(e) => setFilters({ ...filters, product_id: e.target.value })}>
            <option value="">{t("product")}</option>
            {products.map((p) => <option key={p.id} value={p.id}>{p.part_number} - {p.name}</option>)}
          </select>
        </div>
      </div>

      <div className="grid-two">
        <div className="panel">
          <div className="header-row">
            <h3>{t("profitReport")}</h3>
            <button className="secondary-btn" onClick={loadProfit}>{t("load")}</button>
          </div>
          {profit && (
            <DataTable
              columns={[
                { key: "sales_total", label: t("salesTotal") },
                { key: "purchases_total", label: t("purchaseTotal") },
                { key: "gross_profit", label: t("grossProfit") },
                { key: "sales_count", label: t("salesCount") },
                { key: "purchases_count", label: t("purchasesCount") },
              ]}
              rows={[profit]}
            />
          )}
        </div>

        <div className="panel">
          <div className="header-row">
            <h3>{t("stockHistory")}</h3>
            <button className="secondary-btn" onClick={loadStockHistory}>{t("load")}</button>
          </div>
          {stockHistory && (
            <>
              <div style={{ marginBottom: 12 }}>
                <strong>{stockHistory.product.part_number} - {stockHistory.product.name}</strong>
              </div>
              <DataTable
                columns={[
                  { key: "created_at", label: t("date") },
                  { key: "warehouse_name", label: t("warehouse") },
                  { key: "movement_type", label: t("movementType") },
                  { key: "quantity", label: t("quantity") },
                  { key: "reference_type", label: t("referenceType") },
                  { key: "reference_id", label: t("referenceId") },
                  { key: "note", label: t("note") },
                ]}
                rows={stockHistory.movements || []}
              />
            </>
          )}
        </div>
      </div>

      <div className="grid-two">
        <div className="panel">
          <div className="header-row">
            <h3>{t("customerAging")}</h3>
            <button className="secondary-btn" onClick={loadAging}>{t("load")}</button>
          </div>
          <DataTable
            columns={[
              { key: "customer_name", label: t("customer") },
              { key: "balance", label: t("balance") },
              { key: "bucket", label: t("bucket") },
            ]}
            rows={customerAging}
          />
        </div>

        <div className="panel">
          <div className="header-row">
            <h3>{t("supplierAging")}</h3>
            <button className="secondary-btn" onClick={loadAging}>{t("load")}</button>
          </div>
          <DataTable
            columns={[
              { key: "supplier_name", label: t("supplier") },
              { key: "balance", label: t("balance") },
              { key: "bucket", label: t("bucket") },
            ]}
            rows={supplierAging}
          />
        </div>
      </div>

      <div className="panel">
        <h3>{t("excelReports")}</h3>
        <div className="header-row" style={{ marginTop: 12 }}>
          <button className="secondary-btn" onClick={() => exportFile(`/excel/profit-report/export${qsStr}`, "profit_report.xlsx")}>
            {t("exportProfitReport")}
          </button>
          <button className="secondary-btn" onClick={() => exportFile(`/excel/stock-movements/export${qsStr}`, "stock_movements.xlsx")}>
            {t("exportStockMovements")}
          </button>
        </div>
      </div>

      {error && <div className="error-text">{error}</div>}
      {message && <div className="success-text">{message}</div>}
    </>
  );
}
