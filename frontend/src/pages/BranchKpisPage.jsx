import React, { useEffect, useState } from "react";
import { apiFetch } from "../api";
import DataTable from "../components/DataTable";
import { useTranslation } from "react-i18next";

export default function BranchKpisPage() {
  const { t } = useTranslation();
  const [summary, setSummary] = useState({ rows: [] });
  const [matrix, setMatrix] = useState({ sales_rank: [], profit_rank: [], stock_rank: [], transfer_rank: [] });
  const [error, setError] = useState("");

  function loadAll() {
    Promise.all([
      apiFetch("/branch-kpis/summary"),
      apiFetch("/branch-kpis/matrix"),
    ])
      .then(([s, m]) => {
        setSummary(s || { rows: [] });
        setMatrix(m || { sales_rank: [], profit_rank: [], stock_rank: [], transfer_rank: [] });
      })
      .catch((err) => setError(err.message));
  }

  useEffect(() => { loadAll(); }, []);

  return (
    <>
      {error && <div className="error-text">{error}</div>}

      <div className="kpi-grid">
        <div className="kpi-card">
          <div>{t("highestSales")}</div>
          <strong>{summary.highest_sales?.branch_name || "-"}</strong>
        </div>
        <div className="kpi-card">
          <div>{t("highestProfit")}</div>
          <strong>{summary.highest_profit?.branch_name || "-"}</strong>
        </div>
        <div className="kpi-card">
          <div>{t("highestStock")}</div>
          <strong>{summary.highest_stock?.branch_name || "-"}</strong>
        </div>
        <div className="kpi-card">
          <div>{t("mostTransfers")}</div>
          <strong>{summary.most_transfers?.branch_name || "-"}</strong>
        </div>
      </div>

      <div className="panel">
        <h3>{t("branchKpis")}</h3>
        <DataTable
          columns={[
            { key: "branch_name", label: t("branch") },
            { key: "warehouses_count", label: t("warehouses") },
            { key: "sales_total", label: t("salesTotal") },
            { key: "purchase_total", label: t("purchaseTotal") },
            { key: "profit_estimate", label: t("profitEstimate") },
            { key: "stock_quantity", label: t("stockQuantity") },
            { key: "approved_transfers", label: t("approvedTransfers") },
            { key: "stock_per_warehouse", label: t("stockPerWarehouse") },
          ]}
          rows={summary.rows || []}
        />
      </div>

      <div className="grid-two">
        <div className="panel">
          <h3>{t("salesRanking")}</h3>
          <DataTable
            columns={[
              { key: "branch_name", label: t("branch") },
              { key: "sales_total", label: t("salesTotal") },
            ]}
            rows={matrix.sales_rank || []}
          />
        </div>
        <div className="panel">
          <h3>{t("profitRanking")}</h3>
          <DataTable
            columns={[
              { key: "branch_name", label: t("branch") },
              { key: "profit_estimate", label: t("profitEstimate") },
            ]}
            rows={matrix.profit_rank || []}
          />
        </div>
      </div>

      <div className="grid-two">
        <div className="panel">
          <h3>{t("stockRanking")}</h3>
          <DataTable
            columns={[
              { key: "branch_name", label: t("branch") },
              { key: "stock_quantity", label: t("stockQuantity") },
            ]}
            rows={matrix.stock_rank || []}
          />
        </div>
        <div className="panel">
          <h3>{t("transferRanking")}</h3>
          <DataTable
            columns={[
              { key: "branch_name", label: t("branch") },
              { key: "approved_transfers", label: t("approvedTransfers") },
            ]}
            rows={matrix.transfer_rank || []}
          />
        </div>
      </div>
    </>
  );
}
