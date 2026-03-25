import React, { useEffect, useState } from "react";
import { apiFetch } from "../api";
import DataTable from "../components/DataTable";

export default function PayrollProcessingPage() {
  const [scope, setScope] = useState({ companies: [], branches: [] });
  const [runs, setRuns] = useState([]);
  const [summary, setSummary] = useState({});
  const [slips, setSlips] = useState([]);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [form, setForm] = useState({
    period_label: "",
    company_id: "",
    branch_id: "",
    notes: "",
    employee_name: "",
    basic_salary: "",
    allowances: "",
    deductions: "",
  });
  const [items, setItems] = useState([]);

  function load() {
    Promise.all([
      apiFetch("/scope/options"),
      apiFetch("/payroll-processing/runs"),
      apiFetch("/payroll-processing/summary"),
    ]).then(([sc, r, s]) => {
      setScope({ companies: sc.companies || [], branches: sc.branches || [] });
      setRuns(r || []);
      setSummary(s || {});
    }).catch(e => setErr(e.message));
  }

  useEffect(() => { load(); }, []);

  const branches = form.company_id
    ? (scope.branches || []).filter(b => String(b.company_id) === String(form.company_id))
    : (scope.branches || []);

  function addSlip() {
    if (!form.employee_name || !form.basic_salary) return;
    setItems([
      ...items,
      {
        employee_name: form.employee_name,
        basic_salary: Number(form.basic_salary),
        allowances: Number(form.allowances || 0),
        deductions: Number(form.deductions || 0),
        net_salary: Number(form.basic_salary) + Number(form.allowances || 0) - Number(form.deductions || 0),
      }
    ]);
    setForm({ ...form, employee_name: "", basic_salary: "", allowances: "", deductions: "" });
  }

  async function createRun(e) {
    e.preventDefault();
    try {
      setErr(""); setMsg("");
      const res = await apiFetch("/payroll-processing/runs", {
        method: "POST",
        body: JSON.stringify({
          period_label: form.period_label,
          company_id: form.company_id ? Number(form.company_id) : null,
          branch_id: form.branch_id ? Number(form.branch_id) : null,
          notes: form.notes || null,
          slips: items.map(i => ({
            employee_name: i.employee_name,
            basic_salary: i.basic_salary,
            allowances: i.allowances,
            deductions: i.deductions,
          })),
        }),
      });
      setMsg(res.message);
      setItems([]);
      setForm({
        period_label: "", company_id: "", branch_id: "", notes: "",
        employee_name: "", basic_salary: "", allowances: "", deductions: "",
      });
      load();
    } catch (e) {
      setErr(e.message);
    }
  }

  async function action(id, kind) {
    try {
      const res = await apiFetch(`/payroll-processing/runs/${id}/${kind}`, { method: "POST" });
      setMsg(res.message);
      load();
    } catch (e) {
      setErr(e.message);
    }
  }

  async function viewSlips(runId) {
    try {
      const res = await apiFetch(`/payroll-processing/slips?payroll_run_id=${runId}`);
      setSlips(res || []);
    } catch (e) {
      setErr(e.message);
    }
  }

  return (
    <>
      <div className="kpi-grid">
        <div className="kpi-card"><div>Runs</div><strong>{summary.runs_count || 0}</strong></div>
        <div className="kpi-card"><div>Processed</div><strong>{summary.processed_runs || 0}</strong></div>
        <div className="kpi-card"><div>Paid</div><strong>{summary.paid_runs || 0}</strong></div>
        <div className="kpi-card"><div>Total Net Salary</div><strong>{summary.total_net_salary || 0}</strong></div>
      </div>

      <div className="grid-two">
        <div className="panel">
          <h3>Payroll Processing</h3>
          <form className="form-grid" onSubmit={createRun}>
            <input placeholder="Period label (e.g. 2026-03)" value={form.period_label} onChange={e => setForm({ ...form, period_label: e.target.value })} />
            <select value={form.company_id} onChange={e => setForm({ ...form, company_id: e.target.value, branch_id: "" })}>
              <option value="">Company</option>
              {scope.companies.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <select value={form.branch_id} onChange={e => setForm({ ...form, branch_id: e.target.value })}>
              <option value="">Branch</option>
              {branches.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
            <input placeholder="Notes" value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} />

            <input placeholder="Employee name" value={form.employee_name} onChange={e => setForm({ ...form, employee_name: e.target.value })} />
            <input placeholder="Basic salary" value={form.basic_salary} onChange={e => setForm({ ...form, basic_salary: e.target.value })} />
            <input placeholder="Allowances" value={form.allowances} onChange={e => setForm({ ...form, allowances: e.target.value })} />
            <input placeholder="Deductions" value={form.deductions} onChange={e => setForm({ ...form, deductions: e.target.value })} />

            <button className="secondary-btn" type="button" onClick={addSlip}>Add Slip</button>
            <button className="primary-btn" type="submit">Create Payroll Run</button>
          </form>

          <div style={{ marginTop: 12 }}>
            <DataTable
              columns={[
                { key: "employee_name", label: "Employee" },
                { key: "basic_salary", label: "Basic" },
                { key: "allowances", label: "Allowances" },
                { key: "deductions", label: "Deductions" },
                { key: "net_salary", label: "Net" },
              ]}
              rows={items}
            />
          </div>
        </div>

        <div className="panel">
          <h3>Payroll Actions</h3>
          <div style={{ display: "grid", gap: 10 }}>
            {runs.slice(0, 10).map(r => (
              <div key={r.id} className="search-item">
                <div className="header-row">
                  <b>#{r.id} — {r.period_label}</b>
                  <span>{r.status}</span>
                </div>
                <div className="mobile-muted" style={{ marginTop: 6 }}>{r.notes || "-"}</div>
                <div className="header-row" style={{ marginTop: 10 }}>
                  <button className="secondary-btn" onClick={() => viewSlips(r.id)}>View Slips</button>
                  <button className="secondary-btn" onClick={() => action(r.id, "process")}>Process</button>
                  <button className="primary-btn" onClick={() => action(r.id, "mark-paid")}>Mark Paid</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="panel">
        <h3>Payroll Run List</h3>
        <DataTable
          columns={[
            { key: "id", label: "ID" },
            { key: "period_label", label: "Period" },
            { key: "company_id", label: "Company" },
            { key: "branch_id", label: "Branch" },
            { key: "status", label: "Status" },
            { key: "notes", label: "Notes" },
          ]}
          rows={runs}
        />
      </div>

      <div className="panel">
        <h3>Payroll Slips</h3>
        <DataTable
          columns={[
            { key: "employee_name", label: "Employee" },
            { key: "basic_salary", label: "Basic" },
            { key: "allowances", label: "Allowances" },
            { key: "deductions", label: "Deductions" },
            { key: "net_salary", label: "Net" },
            { key: "status", label: "Status" },
          ]}
          rows={slips}
        />
      </div>

      {err && <div className="error-text">{err}</div>}
      {msg && <div className="success-text">{msg}</div>}
    </>
  );
}
