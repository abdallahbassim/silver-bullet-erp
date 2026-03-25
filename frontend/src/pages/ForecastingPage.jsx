import React, { useEffect, useState } from "react";
import { apiFetch } from "../api";
import DataTable from "../components/DataTable";
import { useTranslation } from "react-i18next";

export default function ForecastingPage() {
  const { t } = useTranslation();
  const [demand, setDemand] = useState([]);
  const [purchase, setPurchase] = useState({ count: 0, total_estimated_cost: 0, suggestions: [] });
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([
      apiFetch("/forecasting/demand"),
      apiFetch("/forecasting/purchase-suggestions"),
    ])
      .then(([demandData, purchaseData]) => {
        setDemand(demandData.items || []);
        setPurchase(purchaseData || { count: 0, total_estimated_cost: 0, suggestions: [] });
      })
      .catch((err) => setError(err.message));
  }, []);

  return (
    <>
      {error && <div className="error-text">{error}</div>}

      <div className="grid-two">
        <div className="panel">
          <h3>{t("demandForecast")}</h3>
          <DataTable
            columns={[
              { key: "part_number", label: t("partNumber") },
              { key: "name", label: t("name") },
              { key: "historical_qty_sold", label: t("historicalSold") },
              { key: "current_stock", label: t("currentStock") },
              { key: "forecast_next_cycle", label: t("forecastNextCycle") },
              { key: "shortage_risk", label: t("shortageRisk") },
              { key: "confidence", label: t("confidence") },
            ]}
            rows={demand}
          />
        </div>

        <div className="panel">
          <h3>{t("purchaseAutomation")}</h3>
          <div className="header-row" style={{ marginBottom: 12 }}>
            <strong>{t("suggestionsCount")}: {purchase.count}</strong>
            <strong>{t("estimatedTotalCost")}: {purchase.total_estimated_cost}</strong>
          </div>
          <DataTable
            columns={[
              { key: "part_number", label: t("partNumber") },
              { key: "name", label: t("name") },
              { key: "current_stock", label: t("currentStock") },
              { key: "target_stock", label: t("targetStock") },
              { key: "recommended_order_qty", label: t("recommendedOrderQty") },
              { key: "estimated_unit_cost", label: t("estimatedUnitCost") },
              { key: "estimated_total_cost", label: t("estimatedTotalCost") },
              { key: "suggested_supplier_id", label: t("supplier") },
            ]}
            rows={purchase.suggestions || []}
          />
        </div>
      </div>
    </>
  );
}
