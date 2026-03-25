import React, { useEffect, useState } from "react";
import { apiFetch } from "../api";
import DataTable from "../components/DataTable";

export default function CollectionsPage() {
  const [rows, setRows] = useState([]);
  const [summary, setSummary] = useState({});
  const [err, setErr] = useState("");

  function load() {
    Promise.all([
      apiFetch("/collections/receivables"),
      apiFetch("/collections/summary"),
    ]).then(([r, s]) => {
      setRows(r || []);
      setSummary(s || {});
    }).catch(e => setErr(e.message));
  }

  useEffect(() => { load(); }, []);

  return (
    <>
      <div className="kpi-grid">
        <div className="kpi-card"><div>Total</div><strong>{summary.total_receivables || 0}</strong></div>
        <div className="kpi-card"><div>Invoices</div><strong>{summary.count || 0}</strong></div>
        <div className="kpi-card"><div>90+</div><strong>{summary.bucket_90_plus || 0}</strong></div>
      </div>

      <div className="panel">
        <h3>Receivables</h3>
        <DataTable
          columns={[
            { key: "sale_id", label: "Sale" },
            { key: "customer_id", label: "Customer" },
            { key: "balance", label: "Balance" },
            { key: "age_days", label: "Days" },
            { key: "age_bucket", label: "Bucket" },
          ]}
          rows={rows}
        />
      </div>

      {err && <div className="error-text">{err}</div>}
    </>
  );
}
