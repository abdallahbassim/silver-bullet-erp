import React, { useEffect, useState } from "react";
import { apiFetch } from "../api";
import DataTable from "../components/DataTable";

export default function PayablesPage() {
  const [rows, setRows] = useState([]);
  const [summary, setSummary] = useState({});
  const [err, setErr] = useState("");

  function load() {
    Promise.all([
      apiFetch("/payables/items"),
      apiFetch("/payables/summary"),
    ]).then(([r, s]) => {
      setRows(r || []);
      setSummary(s || {});
    }).catch(e => setErr(e.message));
  }

  useEffect(() => { load(); }, []);

  return (
    <>
      <div className="kpi-grid">
        <div className="kpi-card"><div>Total Payables</div><strong>{summary.total_payables || 0}</strong></div>
        <div className="kpi-card"><div>Documents</div><strong>{summary.count || 0}</strong></div>
        <div className="kpi-card"><div>90+</div><strong>{summary.bucket_90_plus || 0}</strong></div>
      </div>

      <div className="panel">
        <h3>Supplier Payables</h3>
        <DataTable
          columns={[
            { key: "purchase_id", label: "Purchase" },
            { key: "supplier_id", label: "Supplier" },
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
