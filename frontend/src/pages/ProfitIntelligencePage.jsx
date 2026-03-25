import React, { useEffect, useState } from "react";
import { apiFetch } from "../api";
import DataTable from "../components/DataTable";
import { useTranslation } from "react-i18next";

export default function ProfitIntelligencePage() {
  const { t } = useTranslation();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    apiFetch("/profit-intelligence/summary")
      .then(setData)
      .catch((err) => setError(err.message));
  }, []);

  const productCols = [
    { key: "part_number", label: t("partNumber") },
    { key: "name", label: t("name") },
    { key: "qty_sold", label: t("qtySold") },
    { key: "sales_total", label: t("salesTotal") },
    { key: "avg_cost", label: t("avgCost") },
    { key: "avg_sale", label: t("avgSale") },
    { key: "gross_profit", label: t("grossProfit") },
    { key: "margin_pct", label: t("marginPercent") },
    { key: "current_stock", label: t("currentStock") },
  ];

  return (
    <>
      {error && <div className="error-text">{error}</div>}

      <div className="grid-two">
        <div className="panel">
          <h3>{t("bestProducts")}</h3>
          <DataTable columns={productCols} rows={data?.best_products || []} />
        </div>

        <div className="panel">
          <h3>{t("worstProducts")}</h3>
          <DataTable columns={productCols} rows={data?.worst_products || []} />
        </div>
      </div>

      <div className="grid-two">
        <div className="panel">
          <h3>{t("belowCostAlerts")}</h3>
          <DataTable columns={productCols} rows={data?.below_cost_alerts || []} />
        </div>

        <div className="panel">
          <h3>{t("deadStockAlerts")}</h3>
          <DataTable columns={productCols} rows={data?.dead_stock_alerts || []} />
        </div>
      </div>

      <div className="panel">
        <h3>{t("profitPerProduct")}</h3>
        <DataTable columns={productCols} rows={data?.all_products || []} />
      </div>
    </>
  );
}
