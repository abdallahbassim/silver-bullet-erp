import React, { useEffect, useState } from "react";
import { apiFetch } from "../api";
import DataTable from "../components/DataTable";

export default function CustomerStatementsPage() {
  const [summary, setSummary] = useState({});
  const [customers, setCustomers] = useState([]);
  const [selectedCustomer, setSelectedCustomer] = useState("");
  const [statement, setStatement] = useState(null);
  const [err, setErr] = useState("");

  function load() {
    Promise.all([
      apiFetch("/customer-statements/summary"),
      apiFetch("/customer-statements/customers"),
      apiFetch("/customers"),
    ]).then(([s, c]) => {
      setSummary(s || {});
      setCustomers(c || []);
    }).catch(e => setErr(e.message));
  }

  useEffect(() => { load(); }, []);

  async function loadStatement(customerId) {
    try {
      const res = await apiFetch(`/customer-statements/customer/${customerId}`);
      setStatement(res);
    } catch (e) {
      setErr(e.message);
    }
  }

  return (
    <>
      <div className="kpi-grid">
        <div className="kpi-card"><div>Total Receivables</div><strong>{summary.total_receivables || 0}</strong></div>
        <div className="kpi-card"><div>Overdue Amount</div><strong>{summary.overdue_amount || 0}</strong></div>
        <div className="kpi-card"><div>0 - 30</div><strong>{summary.bucket_0_30 || 0}</strong></div>
        <div className="kpi-card"><div>31 - 60</div><strong>{summary.bucket_31_60 || 0}</strong></div>
        <div className="kpi-card"><div>61 - 90</div><strong>{summary.bucket_61_90 || 0}</strong></div>
        <div className="kpi-card"><div>90+</div><strong>{summary.bucket_90_plus || 0}</strong></div>
      </div>

      <div className="panel">
        <h3>Customer Aging Center</h3>
        <DataTable
          columns={[
            { key: "customer_name", label: "Customer" },
            { key: "total_sales", label: "Total Sales" },
            { key: "total_paid", label: "Total Paid" },
            { key: "outstanding", label: "Outstanding" },
            { key: "bucket_0_30", label: "0-30" },
            { key: "bucket_31_60", label: "31-60" },
            { key: "bucket_61_90", label: "61-90" },
            { key: "bucket_90_plus", label: "90+" },
          ]}
          rows={customers}
        />
      </div>

      <div className="panel">
        <h3>Customer Statement</h3>
        <div className="header-row" style={{ marginBottom: 12 }}>
          <select value={selectedCustomer} onChange={(e) => setSelectedCustomer(e.target.value)}>
            <option value="">Select customer</option>
            {customers.map(c => <option key={c.customer_id} value={c.customer_id}>{c.customer_name}</option>)}
          </select>
          <button className="primary-btn" onClick={() => selectedCustomer && loadStatement(selectedCustomer)}>Load Statement</button>
        </div>

        {statement?.customer && (
          <>
            <div className="table-placeholder" style={{ marginBottom: 12 }}>
              <div><b>Name:</b> {statement.customer.name}</div>
              <div><b>Balance:</b> {statement.customer.balance}</div>
              <div><b>Credit Limit:</b> {statement.customer.credit_limit}</div>
              <div><b>Total Open:</b> {statement.totals?.total_open || 0}</div>
            </div>

            <DataTable
              columns={[
                { key: "sale_id", label: "Sale ID" },
                { key: "warehouse_id", label: "Warehouse" },
                { key: "payment_status", label: "Payment Status" },
                { key: "total_amount", label: "Total" },
                { key: "paid_amount", label: "Paid" },
                { key: "open_amount", label: "Open" },
                { key: "age_days", label: "Age Days" },
              ]}
              rows={statement.sales || []}
            />
          </>
        )}
      </div>

      {err && <div className="error-text">{err}</div>}
    </>
  );
}
