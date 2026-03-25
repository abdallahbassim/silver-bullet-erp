import React, { useEffect, useState } from "react";
import { apiFetch } from "../api";
import DataTable from "../components/DataTable";
import { useTranslation } from "react-i18next";

export default function BranchPerformancePage() {
  const { t } = useTranslation();
  const [summary, setSummary] = useState({ rows: [] });
  const [comparison, setComparison] = useState({ sales_ranking: [], profit_ranking: [], stock_ranking: [] });
  const [error, setError] = useState("");

  function loadAll() {
    Promise.all([
      apiFetch("/branch-performance/summary"),
      apiFetch("/branch-performance/comparison"),
    ])
      .then(([s, c]) => {
        setSummary(s || { rows: [] });
        setComparison(c || { sales_ranking: [], profit_ranking: [], stock_ranking: [] });
      })
      .catch((err) => setError(err.message));
  }

  useEffect(() => { loadAll(); }, []);

  return (
    <>
      {error && <div className="error-text">{error}</div>}

      <div className="kpi-grid">
        <div className="kpi-card">
          <div>{t("topSalesBranch")}</div>
          <strong>{summary.top_sales_branch?.branch_name || "-"}</strong>
        </div>
        <div className="kpi-card">
          <div>{t("topProfitBranch")}</div>
          <strong>{summary.top_profit_branch?.branch_name || "-"}</strong>
        </div>
      </div>

      <div className="panel">
        <h3>{t("branchPerformance")}</h3>
        <DataTable
          columns={[
            { key: "branch_name", label: t("branch") },
            { key: "warehouses_count", label: t("warehouses") },
            { key: "sales_total", label: t("salesTotal") },
            { key: "purchase_total", label: t("purchaseTotal") },
            { key: "stock_quantity", label: t("stockQuantity") },
            { key: "profit_estimate", label: t("profitEstimate") },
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
            rows={comparison.sales_ranking || []}
          />
        </div>
        <div className="panel">
          <h3>{t("profitRanking")}</h3>
          <DataTable
            columns={[
              { key: "branch_name", label: t("branch") },
              { key: "profit_estimate", label: t("profitEstimate") },
            ]}
            rows={comparison.profit_ranking || []}
          />
        </div>
      </div>

      <div className="panel">
        <h3>{t("stockRanking")}</h3>
        <DataTable
          columns={[
            { key: "branch_name", label: t("branch") },
            { key: "stock_quantity", label: t("stockQuantity") },
          ]}
          rows={comparison.stock_ranking || []}
        />
      </div>
    </>
  );
}
