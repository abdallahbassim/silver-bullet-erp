import React, { useEffect, useState } from "react";
import { apiFetch } from "../api";
import DataTable from "../components/DataTable";

export default function EmployeeEvaluationsPage() {
  const [employees, setEmployees] = useState([]);
  const [rows, setRows] = useState([]);
  const [summary, setSummary] = useState({});
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [form, setForm] = useState({
    employee_id: "",
    reviewer_name: "",
    review_period: "",
    punctuality_score: "",
    productivity_score: "",
    teamwork_score: "",
    behavior_score: "",
    recommendation: "",
    notes: "",
  });

  function load() {
    Promise.all([
      apiFetch("/employee-attendance/employees"),
      apiFetch("/employee-evaluations/"),
      apiFetch("/employee-evaluations/summary"),
    ]).then(([e, r, s]) => {
      setEmployees(e || []);
      setRows(r || []);
      setSummary(s || {});
    }).catch(e => setErr(e.message));
  }

  useEffect(() => { load(); }, []);

  async function createEvaluation(e) {
    e.preventDefault();
    try {
      setErr(""); setMsg("");
      const res = await apiFetch("/employee-evaluations/", {
        method: "POST",
        body: JSON.stringify({
          employee_id: Number(form.employee_id),
          reviewer_name: form.reviewer_name,
          review_period: form.review_period,
          punctuality_score: Number(form.punctuality_score || 0),
          productivity_score: Number(form.productivity_score || 0),
          teamwork_score: Number(form.teamwork_score || 0),
          behavior_score: Number(form.behavior_score || 0),
          recommendation: form.recommendation || null,
          notes: form.notes || null,
        }),
      });
      setMsg(res.message);
      setForm({
        employee_id: "",
        reviewer_name: "",
        review_period: "",
        punctuality_score: "",
        productivity_score: "",
        teamwork_score: "",
        behavior_score: "",
        recommendation: "",
        notes: "",
      });
      load();
    } catch (e) {
      setErr(e.message);
    }
  }

  async function action(id, kind) {
    try {
      const res = await apiFetch(`/employee-evaluations/${id}/${kind}`, { method: "POST" });
      setMsg(res.message);
      load();
    } catch (e) {
      setErr(e.message);
    }
  }

  return (
    <>
      <div className="kpi-grid">
        <div className="kpi-card"><div>Evaluations</div><strong>{summary.evaluations_count || 0}</strong></div>
        <div className="kpi-card"><div>Submitted</div><strong>{summary.submitted_count || 0}</strong></div>
        <div className="kpi-card"><div>Approved</div><strong>{summary.approved_count || 0}</strong></div>
        <div className="kpi-card"><div>Average Score</div><strong>{summary.average_score || 0}</strong></div>
      </div>

      <div className="grid-two">
        <div className="panel">
          <h3>Employee Evaluations</h3>
          <form className="form-grid" onSubmit={createEvaluation}>
            <select value={form.employee_id} onChange={e => setForm({ ...form, employee_id: e.target.value })}>
              <option value="">Employee</option>
              {employees.map(emp => <option key={emp.id} value={emp.id}>{emp.employee_code} - {emp.full_name}</option>)}
            </select>
            <input placeholder="Reviewer name" value={form.reviewer_name} onChange={e => setForm({ ...form, reviewer_name: e.target.value })} />
            <input placeholder="Review period (e.g. 2026-Q1)" value={form.review_period} onChange={e => setForm({ ...form, review_period: e.target.value })} />
            <input placeholder="Punctuality score" value={form.punctuality_score} onChange={e => setForm({ ...form, punctuality_score: e.target.value })} />
            <input placeholder="Productivity score" value={form.productivity_score} onChange={e => setForm({ ...form, productivity_score: e.target.value })} />
            <input placeholder="Teamwork score" value={form.teamwork_score} onChange={e => setForm({ ...form, teamwork_score: e.target.value })} />
            <input placeholder="Behavior score" value={form.behavior_score} onChange={e => setForm({ ...form, behavior_score: e.target.value })} />
            <input placeholder="Recommendation" value={form.recommendation} onChange={e => setForm({ ...form, recommendation: e.target.value })} />
            <input placeholder="Notes" value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} />
            <button className="primary-btn" type="submit">Create Evaluation</button>
          </form>
        </div>

        <div className="panel">
          <h3>Evaluation Actions</h3>
          <div style={{ display: "grid", gap: 10 }}>
            {rows.slice(0, 10).map(r => (
              <div key={r.id} className="search-item">
                <div className="header-row">
                  <b>#{r.id} — {r.review_period}</b>
                  <span>{r.status}</span>
                </div>
                <div className="mobile-muted" style={{ marginTop: 6 }}>
                  Reviewer: {r.reviewer_name} | Score: {r.total_score}
                </div>
                <div className="header-row" style={{ marginTop: 10 }}>
                  <button className="secondary-btn" onClick={() => action(r.id, "submit")}>Submit</button>
                  <button className="primary-btn" onClick={() => action(r.id, "approve")}>Approve</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="panel">
        <h3>Evaluation List</h3>
        <DataTable
          columns={[
            { key: "employee_id", label: "Employee" },
            { key: "reviewer_name", label: "Reviewer" },
            { key: "review_period", label: "Period" },
            { key: "punctuality_score", label: "Punctuality" },
            { key: "productivity_score", label: "Productivity" },
            { key: "teamwork_score", label: "Teamwork" },
            { key: "behavior_score", label: "Behavior" },
            { key: "total_score", label: "Total" },
            { key: "status", label: "Status" },
          ]}
          rows={rows}
        />
      </div>

      {err && <div className="error-text">{err}</div>}
      {msg && <div className="success-text">{msg}</div>}
    </>
  );
}
