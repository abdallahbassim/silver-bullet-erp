import React, { useEffect, useState } from "react";
import { apiFetch } from "../api";
import DataTable from "../components/DataTable";

export default function EmployeeAdvancesPage() {
  const [employees, setEmployees] = useState([]);
  const [rows, setRows] = useState([]);
  const [deductions, setDeductions] = useState([]);
  const [summary, setSummary] = useState({});
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [selectedAdvance, setSelectedAdvance] = useState("");
  const [form, setForm] = useState({
    employee_id: "",
    advance_type: "advance",
    amount: "",
    installment_count: "1",
    start_period: "",
    notes: "",
  });
  const [deductionForm, setDeductionForm] = useState({
    period_label: "",
    deduction_amount: "",
  });

  function load() {
    Promise.all([
      apiFetch("/employee-attendance/employees"),
      apiFetch("/employee-advances/"),
      apiFetch("/employee-advances/summary"),
    ]).then(([e, r, s]) => {
      setEmployees(e || []);
      setRows(r || []);
      setSummary(s || {});
    }).catch(e => setErr(e.message));
  }

  useEffect(() => { load(); }, []);

  async function createAdvance(e) {
    e.preventDefault();
    try {
      setErr(""); setMsg("");
      const res = await apiFetch("/employee-advances/", {
        method: "POST",
        body: JSON.stringify({
          employee_id: Number(form.employee_id),
          advance_type: form.advance_type,
          amount: Number(form.amount),
          installment_count: Number(form.installment_count || 1),
          start_period: form.start_period || null,
          notes: form.notes || null,
        }),
      });
      setMsg(res.message);
      setForm({ employee_id: "", advance_type: "advance", amount: "", installment_count: "1", start_period: "", notes: "" });
      load();
    } catch (e) {
      setErr(e.message);
    }
  }

  async function action(id, kind) {
    try {
      const res = await apiFetch(`/employee-advances/${id}/${kind}`, { method: "POST" });
      setMsg(res.message);
      load();
    } catch (e) {
      setErr(e.message);
    }
  }

  async function viewDeductions(id) {
    try {
      setSelectedAdvance(id);
      const res = await apiFetch(`/employee-advances/deductions?advance_id=${id}`);
      setDeductions(res || []);
    } catch (e) {
      setErr(e.message);
    }
  }

  async function postDeduction() {
    if (!selectedAdvance) return;
    try {
      const res = await apiFetch(`/employee-advances/${selectedAdvance}/post-deduction`, {
        method: "POST",
        body: JSON.stringify({
          period_label: deductionForm.period_label || null,
          deduction_amount: deductionForm.deduction_amount ? Number(deductionForm.deduction_amount) : null,
        }),
      });
      setMsg(res.message);
      setDeductionForm({ period_label: "", deduction_amount: "" });
      viewDeductions(selectedAdvance);
      load();
    } catch (e) {
      setErr(e.message);
    }
  }

  return (
    <>
      <div className="kpi-grid">
        <div className="kpi-card"><div>Total</div><strong>{summary.total_requests || 0}</strong></div>
        <div className="kpi-card"><div>Active</div><strong>{summary.active_count || 0}</strong></div>
        <div className="kpi-card"><div>Remaining</div><strong>{summary.remaining_total || 0}</strong></div>
        <div className="kpi-card"><div>Loans</div><strong>{summary.loan_count || 0}</strong></div>
      </div>

      <div className="grid-two">
        <div className="panel">
          <h3>Employee Advances / Loans</h3>
          <form className="form-grid" onSubmit={createAdvance}>
            <select value={form.employee_id} onChange={e => setForm({ ...form, employee_id: e.target.value })}>
              <option value="">Employee</option>
              {employees.map(emp => <option key={emp.id} value={emp.id}>{emp.employee_code} - {emp.full_name}</option>)}
            </select>
            <select value={form.advance_type} onChange={e => setForm({ ...form, advance_type: e.target.value })}>
              <option value="advance">Advance</option>
              <option value="loan">Loan</option>
            </select>
            <input placeholder="Amount" value={form.amount} onChange={e => setForm({ ...form, amount: e.target.value })} />
            <input placeholder="Installments" value={form.installment_count} onChange={e => setForm({ ...form, installment_count: e.target.value })} />
            <input placeholder="Start period (e.g. 2026-03)" value={form.start_period} onChange={e => setForm({ ...form, start_period: e.target.value })} />
            <input placeholder="Notes" value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} />
            <button className="primary-btn" type="submit">Create Request</button>
          </form>
        </div>

        <div className="panel">
          <h3>Advance Actions</h3>
          <div style={{ display: "grid", gap: 10 }}>
            {rows.slice(0, 10).map(r => (
              <div key={r.id} className="search-item">
                <div className="header-row">
                  <b>#{r.id} — {r.advance_type}</b>
                  <span>{r.status}</span>
                </div>
                <div className="mobile-muted" style={{ marginTop: 6 }}>
                  Amount: {r.amount} | Remaining: {r.remaining_amount} | Monthly: {r.monthly_installment}
                </div>
                <div className="header-row" style={{ marginTop: 10 }}>
                  <button className="secondary-btn" onClick={() => action(r.id, "submit")}>Submit</button>
                  <button className="secondary-btn" onClick={() => action(r.id, "approve")}>Approve</button>
                  <button className="secondary-btn" onClick={() => viewDeductions(r.id)}>View Deductions</button>
                  <button className="primary-btn" onClick={() => action(r.id, "reject")}>Reject</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="panel">
        <h3>Advance / Loan List</h3>
        <DataTable
          columns={[
            { key: "employee_id", label: "Employee" },
            { key: "advance_type", label: "Type" },
            { key: "amount", label: "Amount" },
            { key: "installment_count", label: "Installments" },
            { key: "monthly_installment", label: "Monthly" },
            { key: "remaining_amount", label: "Remaining" },
            { key: "status", label: "Status" },
          ]}
          rows={rows}
        />
      </div>

      <div className="panel">
        <h3>Deductions {selectedAdvance ? `(Advance ${selectedAdvance})` : ""}</h3>
        <div className="header-row" style={{ marginBottom: 12 }}>
          <input
            placeholder="Period label"
            value={deductionForm.period_label}
            onChange={e => setDeductionForm({ ...deductionForm, period_label: e.target.value })}
          />
          <input
            placeholder="Deduction amount"
            value={deductionForm.deduction_amount}
            onChange={e => setDeductionForm({ ...deductionForm, deduction_amount: e.target.value })}
          />
          <button className="primary-btn" onClick={postDeduction}>Post Deduction</button>
        </div>

        <DataTable
          columns={[
            { key: "advance_id", label: "Advance" },
            { key: "period_label", label: "Period" },
            { key: "deduction_amount", label: "Deduction" },
            { key: "remaining_amount", label: "Remaining" },
          ]}
          rows={deductions}
        />
      </div>

      {err && <div className="error-text">{err}</div>}
      {msg && <div className="success-text">{msg}</div>}
    </>
  );
}
