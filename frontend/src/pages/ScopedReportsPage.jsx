import React, { useEffect, useState } from "react";
import { apiFetch } from "../api";
import DataTable from "../components/DataTable";
import { useTranslation } from "react-i18next";

export default function ScopedReportsPage() {
  const { t } = useTranslation();
  const [scope, setScope] = useState({ companies: [], branches: [] });
  const [filters, setFilters] = useState({ company_id: "", branch_id: "" });
  const [dashboard, setDashboard] = useState(null);
  const [stock, setStock] = useState([]);
  const [sales, setSales] = useState([]);
  const [purchases, setPurchases] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    apiFetch("/scope/options")
      .then(setScope)
      .catch((err) => setError(err.message));
  }, []);

  async function loadData() {
    try {
      setError("");
      const qs = new URLSearchParams();
      if (filters.company_id) qs.set("company_id", filters.company_id);
      if (filters.branch_id) qs.set("branch_id", filters.branch_id);
      const suffix = qs.toString() ? `?${qs.toString()}` : "";
      const [d, s, p, st] = await Promise.all([
        apiFetch(`/scope-reports/dashboard${suffix}`),
        apiFetch(`/scope-reports/sales${suffix}`),
        apiFetch(`/scope-reports/purchases${suffix}`),
        apiFetch(`/scope-reports/stock${suffix}`),
      ]);
      setDashboard(d);
      setSales(s);
      setPurchases(p);
      setStock(st);
    } catch (err) {
      setError(err.message);
    }
  }

  const filteredBranches = filters.company_id
    ? (scope.branches || []).filter((b) => String(b.company_id) === String(filters.company_id))
    : (scope.branches || []);

  return (
    <>
      <div className="panel">
        <h3>{t("scopedReports")}</h3>
        <div className="form-grid">
          <select value={filters.company_id} onChange={(e) => setFilters({ company_id: e.target.value, branch_id: "" })}>
            <option value="">{t("company")}</option>
            {(scope.companies || []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <select value={filters.branch_id} onChange={(e) => setFilters({ ...filters, branch_id: e.target.value })}>
            <option value="">{t("branch")}</option>
            {filteredBranches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
          </select>
          <button className="primary-btn" onClick={loadData}>{t("load")}</button>
        </div>
        {error && <div className="error-text">{error}</div>}
      </div>

      {dashboard && (
        <div className="kpi-grid">
          <div className="kpi-card"><div>{t("salesTotal")}</div><strong>{dashboard.sales_total}</strong></div>
          <div className="kpi-card"><div>{t("purchaseTotal")}</div><strong>{dashboard.purchases_total}</strong></div>
          <div className="kpi-card"><div>{t("stockQuantity")}</div><strong>{dashboard.stock_quantity}</strong></div>
          <div className="kpi-card"><div>{t("warehouses")}</div><strong>{dashboard.warehouses}</strong></div>
        </div>
      )}

      <div className="grid-two">
        <div className="panel">
          <h3>{t("sales")}</h3>
          <DataTable
            columns={[
              { key: "id", label: "ID" },
              { key: "customer_name", label: t("customer") },
              { key: "warehouse_name", label: t("warehouse") },
              { key: "total_amount", label: t("total") },
              { key: "payment_status", label: t("status") },
            ]}
            rows={sales}
          />
        </div>

        <div className="panel">
          <h3>{t("purchases")}</h3>
          <DataTable
            columns={[
              { key: "id", label: "ID" },
              { key: "supplier_name", label: t("supplier") },
              { key: "warehouse_name", label: t("warehouse") },
              { key: "total_amount", label: t("total") },
              { key: "payment_status", label: t("status") },
            ]}
            rows={purchases}
          />
        </div>
      </div>

      <div className="panel">
        <h3>{t("stock")}</h3>
        <DataTable
          columns={[
            { key: "part_number", label: t("partNumber") },
            { key: "product_name", label: t("name") },
            { key: "warehouse_name", label: t("warehouse") },
            { key: "company_id", label: t("company") },
            { key: "branch_id", label: t("branch") },
            { key: "quantity", label: t("quantity") },
          ]}
          rows={stock}
        />
      </div>
    </>
  );
}
