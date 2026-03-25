import React, { useEffect, useState } from "react";
import { apiFetch } from "../api";
import DataTable from "../components/DataTable";

export default function EmployeeTrainingPage() {
  const [employees, setEmployees] = useState([]);
  const [rows, setRows] = useState([]);
  const [summary, setSummary] = useState({});
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [selectedEmployee, setSelectedEmployee] = useState("");
  const [form, setForm] = useState({
    employee_id: "",
    training_title: "",
    provider: "",
    training_type: "technical",
    start_date: "",
    end_date: "",
    status: "planned",
    score: "",
    certificate_path: "",
    notes: "",
  });

  function load() {
    Promise.all([
      apiFetch("/employee-attendance/employees"),
      apiFetch("/employee-training/"),
      apiFetch("/employee-training/summary"),
    ]).then(([e, r, s]) => {
      setEmployees(e || []);
      setRows(r || []);
      setSummary(s || {});
    }).catch(e => setErr(e.message));
  }

  useEffect(() => { load(); }, []);

  async function createTraining(e) {
    e.preventDefault();
    try {
      setErr(""); setMsg("");
      const res = await apiFetch("/employee-training/", {
        method: "POST",
        body: JSON.stringify({
          employee_id: Number(form.employee_id),
          training_title: form.training_title,
          provider: form.provider || null,
          training_type: form.training_type || null,
          start_date: form.start_date ? new Date(form.start_date).toISOString() : null,
          end_date: form.end_date ? new Date(form.end_date).toISOString() : null,
          status: form.status,
          score: Number(form.score || 0),
          certificate_path: form.certificate_path || null,
          notes: form.notes || null,
        }),
      });
      setMsg(res.message);
      setForm({
        employee_id: "", training_title: "", provider: "", training_type: "technical",
        start_date: "", end_date: "", status: "planned", score: "", certificate_path: "", notes: "",
      });
      load();
    } catch (e) {
      setErr(e.message);
    }
  }

  async function filterEmployee() {
    try {
      const url = selectedEmployee
        ? `/employee-training/?employee_id=${selectedEmployee}`
        : "/employee-training/";
      const res = await apiFetch(url);
      setRows(res || []);
    } catch (e) {
      setErr(e.message);
    }
  }

  async function markCompleted(id) {
    try {
      const res = await apiFetch(`/employee-training/${id}/update`, {
        method: "POST",
        body: JSON.stringify({ status: "completed" }),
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
        <div className="kpi-card"><div>Training Records</div><strong>{summary.training_count || 0}</strong></div>
        <div className="kpi-card"><div>Planned</div><strong>{summary.planned_count || 0}</strong></div>
        <div className="kpi-card"><div>Completed</div><strong>{summary.completed_count || 0}</strong></div>
        <div className="kpi-card"><div>Average Score</div><strong>{summary.average_score || 0}</strong></div>
      </div>

      <div className="grid-two">
        <div className="panel">
          <h3>Training & Development</h3>
          <form className="form-grid" onSubmit={createTraining}>
            <select value={form.employee_id} onChange={e => setForm({ ...form, employee_id: e.target.value })}>
              <option value="">Employee</option>
              {employees.map(emp => <option key={emp.id} value={emp.id}>{emp.employee_code} - {emp.full_name}</option>)}
            </select>
            <input placeholder="Training title" value={form.training_title} onChange={e => setForm({ ...form, training_title: e.target.value })} />
            <input placeholder="Provider" value={form.provider} onChange={e => setForm({ ...form, provider: e.target.value })} />
            <select value={form.training_type} onChange={e => setForm({ ...form, training_type: e.target.value })}>
              <option value="technical">Technical</option>
              <option value="safety">Safety</option>
              <option value="management">Management</option>
              <option value="onboarding">Onboarding</option>
              <option value="other">Other</option>
            </select>
            <input type="date" value={form.start_date} onChange={e => setForm({ ...form, start_date: e.target.value })} />
            <input type="date" value={form.end_date} onChange={e => setForm({ ...form, end_date: e.target.value })} />
            <select value={form.status} onChange={e => setForm({ ...form, status: e.target.value })}>
              <option value="planned">Planned</option>
              <option value="in_progress">In Progress</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
            </select>
            <input placeholder="Score" value={form.score} onChange={e => setForm({ ...form, score: e.target.value })} />
            <input placeholder="Certificate path / file name" value={form.certificate_path} onChange={e => setForm({ ...form, certificate_path: e.target.value })} />
            <input placeholder="Notes" value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} />
            <button className="primary-btn" type="submit">Create Training</button>
          </form>
        </div>

        <div className="panel">
          <h3>Training Center</h3>
          <div className="header-row" style={{ marginBottom: 12 }}>
            <select value={selectedEmployee} onChange={e => setSelectedEmployee(e.target.value)}>
              <option value="">All employees</option>
              {employees.map(emp => <option key={emp.id} value={emp.id}>{emp.full_name}</option>)}
            </select>
            <button className="secondary-btn" onClick={filterEmployee}>Filter</button>
          </div>

          <div style={{ display: "grid", gap: 10 }}>
            {rows.slice(0, 10).map(r => (
              <div key={r.id} className="search-item">
                <div className="header-row">
                  <b>{r.training_title}</b>
                  <span>{r.status}</span>
                </div>
                <div className="mobile-muted" style={{ marginTop: 6 }}>
                  Provider: {r.provider || "-"} | Score: {r.score}
                </div>
                <div className="header-row" style={{ marginTop: 10 }}>
                  <button className="primary-btn" onClick={() => markCompleted(r.id)}>Mark Completed</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="panel">
        <h3>Training List</h3>
        <DataTable
          columns={[
            { key: "employee_id", label: "Employee" },
            { key: "training_title", label: "Title" },
            { key: "provider", label: "Provider" },
            { key: "training_type", label: "Type" },
            { key: "status", label: "Status" },
            { key: "score", label: "Score" },
            { key: "certificate_path", label: "Certificate" },
          ]}
          rows={rows}
        />
      </div>

      {err && <div className="error-text">{err}</div>}
      {msg && <div className="success-text">{msg}</div>}
    </>
  );
}
