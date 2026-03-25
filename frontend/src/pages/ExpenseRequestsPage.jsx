import React, { useEffect, useState } from "react";
import { apiFetch } from "../api";
import DataTable from "../components/DataTable";

export default function ExpenseRequestsPage() {
  const [scope, setScope] = useState({ companies: [], branches: [], warehouses: [] });
  const [rows, setRows] = useState([]);
  const [summary, setSummary] = useState({});
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [form, setForm] = useState({
    company_id: "",
    branch_id: "",
    warehouse_id: "",
    title: "",
    category: "",
    amount: "",
    receipt_path: "",
    notes: "",
  });

  function load() {
    Promise.all([
      apiFetch("/scope/options"),
      apiFetch("/expense-requests/"),
      apiFetch("/expense-requests/summary"),
    ]).then(([sc, r, s]) => {
      setScope({ companies: sc.companies || [], branches: sc.branches || [], warehouses: sc.warehouses || [] });
      setRows(r || []);
      setSummary(s || {});
    }).catch(e => setErr(e.message));
  }

  useEffect(() => { load(); }, []);

  const branches = form.company_id
    ? (scope.branches || []).filter(b => String(b.company_id) === String(form.company_id))
    : (scope.branches || []);

  async function createRequest(e) {
    e.preventDefault();
    try {
      setErr(""); setMsg("");
      const res = await apiFetch("/expense-requests/", {
        method: "POST",
        body: JSON.stringify({
          company_id: form.company_id ? Number(form.company_id) : null,
          branch_id: form.branch_id ? Number(form.branch_id) : null,
          warehouse_id: form.warehouse_id ? Number(form.warehouse_id) : null,
          title: form.title,
          category: form.category || null,
          amount: Number(form.amount),
          receipt_path: form.receipt_path || null,
          notes: form.notes || null,
        }),
      });
      setMsg(res.message);
      setForm({
        company_id: "", branch_id: "", warehouse_id: "",
        title: "", category: "", amount: "", receipt_path: "", notes: "",
      });
      load();
    } catch (e) {
      setErr(e.message);
    }
  }

  async function action(id, kind) {
    try {
      const res = await apiFetch(`/expense-requests/${id}/${kind}`, { method: "POST" });
      setMsg(res.message);
      load();
    } catch (e) {
      setErr(e.message);
    }
  }

  return (
    <>
      <div className="kpi-grid">
        <div className="kpi-card"><div>Draft</div><strong>{summary.draft_count || 0}</strong></div>
        <div className="kpi-card"><div>Submitted</div><strong>{summary.submitted_count || 0}</strong></div>
        <div className="kpi-card"><div>Approved</div><strong>{summary.approved_count || 0}</strong></div>
        <div className="kpi-card"><div>Paid</div><strong>{summary.paid_count || 0}</strong></div>
      </div>

      <div className="grid-two">
        <div className="panel">
          <h3>Expense Requests</h3>
          <form className="form-grid" onSubmit={createRequest}>
            <select value={form.company_id} onChange={e => setForm({ ...form, company_id: e.target.value, branch_id: "" })}>
              <option value="">Company</option>
              {scope.companies.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <select value={form.branch_id} onChange={e => setForm({ ...form, branch_id: e.target.value })}>
              <option value="">Branch</option>
              {branches.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
            <select value={form.warehouse_id} onChange={e => setForm({ ...form, warehouse_id: e.target.value })}>
              <option value="">Warehouse</option>
              {scope.warehouses.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
            </select>

            <input placeholder="Title" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} />
            <input placeholder="Category" value={form.category} onChange={e => setForm({ ...form, category: e.target.value })} />
            <input placeholder="Amount" value={form.amount} onChange={e => setForm({ ...form, amount: e.target.value })} />
            <input placeholder="Receipt path / file name" value={form.receipt_path} onChange={e => setForm({ ...form, receipt_path: e.target.value })} />
            <input placeholder="Notes" value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} />
            <button type="submit" className="primary-btn">Create Expense Request</button>
          </form>
        </div>

        <div className="panel">
          <h3>Expense Actions</h3>
          <div style={{ display: "grid", gap: 10 }}>
            {rows.slice(0, 10).map(r => (
              <div key={r.id} className="search-item">
                <div className="header-row">
                  <b>#{r.id} — {r.title}</b>
                  <span>{r.status}</span>
                </div>
                <div className="mobile-muted" style={{ marginTop: 6 }}>{r.category || "-"} | {r.amount}</div>
                <div className="header-row" style={{ marginTop: 10 }}>
                  <button className="secondary-btn" onClick={() => action(r.id, "submit")}>Submit</button>
                  <button className="secondary-btn" onClick={() => action(r.id, "approve")}>Approve</button>
                  <button className="secondary-btn" onClick={() => action(r.id, "reject")}>Reject</button>
                  <button className="primary-btn" onClick={() => action(r.id, "mark-paid")}>Mark Paid</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="panel">
        <h3>Expense Request List</h3>
        <DataTable
          columns={[
            { key: "id", label: "ID" },
            { key: "title", label: "Title" },
            { key: "category", label: "Category" },
            { key: "amount", label: "Amount" },
            { key: "status", label: "Status" },
            { key: "company_id", label: "Company" },
            { key: "branch_id", label: "Branch" },
            { key: "warehouse_id", label: "Warehouse" },
          ]}
          rows={rows}
        />
      </div>

      {err && <div className="error-text">{err}</div>}
      {msg && <div className="success-text">{msg}</div>}
    </>
  );
}
