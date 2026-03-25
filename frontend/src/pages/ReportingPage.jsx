import React, { useEffect, useState } from "react";
import { apiFetch } from "../api";
import DataTable from "../components/DataTable";

export default function ReportingPage() {
  const [pl, setPl] = useState({});
  const [inventory, setInventory] = useState([]);

  useEffect(() => {
    apiFetch("/reporting/profit-loss").then(setPl);
    apiFetch("/reporting/inventory-report").then(setInventory);
  }, []);

  return (
    <>
      <div className="kpi-grid">
        <div className="kpi-card"><div>Sales</div><strong>{pl.total_sales || 0}</strong></div>
        <div className="kpi-card"><div>Cost</div><strong>{pl.total_cost || 0}</strong></div>
        <div className="kpi-card"><div>Profit</div><strong>{pl.profit || 0}</strong></div>
      </div>

      <div className="panel">
        <h3>Inventory Report</h3>
        <DataTable
          columns={[
            { key: "name", label: "Product" },
            { key: "qty", label: "Quantity" },
            { key: "value", label: "Value" },
          ]}
          rows={inventory}
        />
      </div>
    </>
  );
}
