import React, { useEffect, useState } from "react";
import { apiFetch } from "../api";
import DataTable from "../components/DataTable";

export default function LeaveRequestsPage() {
  const [employees, setEmployees] = useState([]);
  const [rows, setRows] = useState([]);
  const [summary, setSummary] = useState({});
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [form, setForm] = useState({
    employee_id: "",
    leave_type: "annual",
    start_date: "",
    end_date: "",
    reason: "",
  });

  function load() {
    Promise.all([
      apiFetch("/employee-attendance/employees"),
      apiFetch("/leave-requests/"),
      apiFetch("/leave-requests/summary"),
    ]).then(([e, r, s]) => {
      setEmployees(e || []);
      setRows(r || []);
      setSummary(s || {});
    }).catch(e => setErr(e.message));
  }

  useEffect(() => { load(); }, []);

  async function createRequest(e) {
    e.preventDefault();
    try {
      setErr(""); setMsg("");
      const res = await apiFetch("/leave-requests/", {
        method: "POST",
        body: JSON.stringify({
          employee_id: Number(form.employee_id),
          leave_type: form.leave_type,
          start_date: new Date(form.start_date).toISOString(),
          end_date: new Date(form.end_date).toISOString(),
          reason: form.reason || null,
        }),
      });
      setMsg(res.message);
      setForm({ employee_id: "", leave_type: "annual", start_date: "", end_date: "", reason: "" });
      load();
    } catch (e) {
      setErr(e.message);
    }
  }

  async function action(id, kind) {
    try {
      const res = await apiFetch(`/leave-requests/${id}/${kind}`, { method: "POST" });
      setMsg(res.message);
      load();
    } catch (e) {
      setErr(e.message);
    }
  }

  return (
    <>
      <div className="kpi-grid">
        <div className="kpi-card"><div>Total</div><strong>{summary.total_requests || 0}</strong></div>
        <div className="kpi-card"><div>Submitted</div><strong>{summary.submitted_count || 0}</strong></div>
        <div className="kpi-card"><div>Approved</div><strong>{summary.approved_count || 0}</strong></div>
        <div className="kpi-card"><div>Rejected</div><strong>{summary.rejected_count || 0}</strong></div>
      </div>

      <div className="grid-two">
        <div className="panel">
          <h3>Leave Requests</h3>
          <form className="form-grid" onSubmit={createRequest}>
            <select value={form.employee_id} onChange={e => setForm({ ...form, employee_id: e.target.value })}>
              <option value="">Employee</option>
              {employees.map(emp => <option key={emp.id} value={emp.id}>{emp.employee_code} - {emp.full_name}</option>)}
            </select>
            <select value={form.leave_type} onChange={e => setForm({ ...form, leave_type: e.target.value })}>
              <option value="annual">Annual</option>
              <option value="sick">Sick</option>
              <option value="unpaid">Unpaid</option>
              <option value="emergency">Emergency</option>
            </select>
            <input type="date" value={form.start_date} onChange={e => setForm({ ...form, start_date: e.target.value })} />
            <input type="date" value={form.end_date} onChange={e => setForm({ ...form, end_date: e.target.value })} />
            <input placeholder="Reason" value={form.reason} onChange={e => setForm({ ...form, reason: e.target.value })} />
            <button className="primary-btn" type="submit">Create Leave Request</button>
          </form>
        </div>

        <div className="panel">
          <h3>Leave Actions</h3>
          <div style={{ display: "grid", gap: 10 }}>
            {rows.slice(0, 10).map(r => (
              <div key={r.id} className="search-item">
                <div className="header-row">
                  <b>#{r.id} — {r.leave_type}</b>
                  <span>{r.status}</span>
                </div>
                <div className="mobile-muted" style={{ marginTop: 6 }}>{r.start_date?.slice(0,10)} → {r.end_date?.slice(0,10)} | {r.days_count} days</div>
                <div className="header-row" style={{ marginTop: 10 }}>
                  <button className="secondary-btn" onClick={() => action(r.id, "submit")}>Submit</button>
                  <button className="secondary-btn" onClick={() => action(r.id, "approve")}>Approve</button>
                  <button className="primary-btn" onClick={() => action(r.id, "reject")}>Reject</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="panel">
        <h3>Leave Request List</h3>
        <DataTable
          columns={[
            { key: "employee_id", label: "Employee" },
            { key: "leave_type", label: "Type" },
            { key: "start_date", label: "Start" },
            { key: "end_date", label: "End" },
            { key: "days_count", label: "Days" },
            { key: "status", label: "Status" },
            { key: "reason", label: "Reason" },
          ]}
          rows={rows}
        />
      </div>

      {err && <div className="error-text">{err}</div>}
      {msg && <div className="success-text">{msg}</div>}
    </>
  );
}
