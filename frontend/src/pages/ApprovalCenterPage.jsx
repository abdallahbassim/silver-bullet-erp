import React, { useEffect, useState } from "react";
import { apiFetch } from "../api";
import DataTable from "../components/DataTable";

export default function ApprovalCenterPage() {
  const [rows, setRows] = useState([]);
  const [summary, setSummary] = useState({});
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [form, setForm] = useState({
    document_type: "purchase",
    document_id: "",
    document_code: "",
    requested_by: "",
    assigned_to: "",
    priority: "medium",
    remarks: "",
  });

  function load() {
    Promise.all([
      apiFetch("/approval-center/items"),
      apiFetch("/approval-center/summary"),
    ]).then(([r, s]) => {
      setRows(r || []);
      setSummary(s || {});
    }).catch(e => setErr(e.message));
  }

  useEffect(() => { load(); }, []);

  async function createItem(e) {
    e.preventDefault();
    try {
      setErr(""); setMsg("");
      const res = await apiFetch("/approval-center/items", {
        method: "POST",
        body: JSON.stringify({
          document_type: form.document_type,
          document_id: Number(form.document_id),
          document_code: form.document_code || null,
          requested_by: form.requested_by || null,
          assigned_to: form.assigned_to || null,
          priority: form.priority,
          remarks: form.remarks || null,
        }),
      });
      setMsg(res.message);
      setForm({
        document_type: "purchase",
        document_id: "",
        document_code: "",
        requested_by: "",
        assigned_to: "",
        priority: "medium",
        remarks: "",
      });
      load();
    } catch (e) {
      setErr(e.message);
    }
  }

  async function decide(id, status) {
    try {
      const res = await apiFetch(`/approval-center/items/${id}/update`, {
        method: "POST",
        body: JSON.stringify({ status }),
      });
      setMsg(res.message);
      load();
    } catch (e) {
      setErr(e.message);
    }
  }

  return (
    <>
      <div className="kpi-grid">
        <div className="kpi-card"><div>Items</div><strong>{summary.items_count || 0}</strong></div>
        <div className="kpi-card"><div>Pending</div><strong>{summary.pending_count || 0}</strong></div>
        <div className="kpi-card"><div>Approved</div><strong>{summary.approved_count || 0}</strong></div>
        <div className="kpi-card"><div>Rejected</div><strong>{summary.rejected_count || 0}</strong></div>
      </div>

      <div className="grid-two">
        <div className="panel">
          <h3>Create Approval Item</h3>
          <form className="form-grid" onSubmit={createItem}>
            <select value={form.document_type} onChange={e => setForm({ ...form, document_type: e.target.value })}>
              <option value="purchase">Purchase</option>
              <option value="expense">Expense</option>
              <option value="return">Return</option>
              <option value="service_order">Service Order</option>
              <option value="other">Other</option>
            </select>
            <input placeholder="Document ID" value={form.document_id} onChange={e => setForm({ ...form, document_id: e.target.value })} />
            <input placeholder="Document code" value={form.document_code} onChange={e => setForm({ ...form, document_code: e.target.value })} />
            <input placeholder="Requested by" value={form.requested_by} onChange={e => setForm({ ...form, requested_by: e.target.value })} />
            <input placeholder="Assigned to" value={form.assigned_to} onChange={e => setForm({ ...form, assigned_to: e.target.value })} />
            <select value={form.priority} onChange={e => setForm({ ...form, priority: e.target.value })}>
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="urgent">Urgent</option>
            </select>
            <input placeholder="Remarks" value={form.remarks} onChange={e => setForm({ ...form, remarks: e.target.value })} />
            <button className="primary-btn" type="submit">Create</button>
          </form>
        </div>

        <div className="panel">
          <h3>Approval Breakdown</h3>
          <div className="kpi-grid">
            <div className="kpi-card"><div>Purchase</div><strong>{summary.purchase_count || 0}</strong></div>
            <div className="kpi-card"><div>Expense</div><strong>{summary.expense_count || 0}</strong></div>
            <div className="kpi-card"><div>Return</div><strong>{summary.return_count || 0}</strong></div>
            <div className="kpi-card"><div>Service</div><strong>{summary.service_order_count || 0}</strong></div>
          </div>
        </div>
      </div>

      <div className="panel">
        <h3>Approval Inbox</h3>
        <div style={{ display: "grid", gap: 10, marginBottom: 12 }}>
          {rows.slice(0, 12).map(r => (
            <div key={r.id} className="search-item">
              <div className="header-row">
                <b>{r.document_type} #{r.document_id}</b>
                <span>{r.status}</span>
              </div>
              <div className="mobile-muted" style={{ marginTop: 6 }}>
                Priority: {r.priority} | Assigned: {r.assigned_to || "-"} | Requested by: {r.requested_by || "-"}
              </div>
              <div className="header-row" style={{ marginTop: 10 }}>
                <button className="secondary-btn" onClick={() => decide(r.id, "approved")}>Approve</button>
                <button className="primary-btn" onClick={() => decide(r.id, "rejected")}>Reject</button>
              </div>
            </div>
          ))}
        </div>
        <DataTable
          columns={[
            { key: "document_type", label: "Type" },
            { key: "document_code", label: "Code" },
            { key: "requested_by", label: "Requested By" },
            { key: "assigned_to", label: "Assigned To" },
            { key: "priority", label: "Priority" },
            { key: "status", label: "Status" },
            { key: "decision_at", label: "Decision At" },
          ]}
          rows={rows}
        />
      </div>

      {err && <div className="error-text">{err}</div>}
      {msg && <div className="success-text">{msg}</div>}
    </>
  );
}
