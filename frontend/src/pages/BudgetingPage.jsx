import React, { useEffect, useState } from "react";
import { apiFetch } from "../api";
import DataTable from "../components/DataTable";

export default function BudgetingPage() {
  const [scope, setScope] = useState({ companies: [], branches: [] });
  const [plans, setPlans] = useState([]);
  const [summary, setSummary] = useState({});
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  const [form, setForm] = useState({
    budget_code: "",
    budget_name: "",
    period_label: "",
    company_id: "",
    branch_id: "",
    revenue_target: "",
    expense_budget: "",
    profit_target: "",
    notes: "",
  });

  function load() {
    Promise.all([
      apiFetch("/scope/options"),
      apiFetch("/budgeting/plans"),
      apiFetch("/budgeting/summary"),
    ]).then(([sc, p, s]) => {
      setScope({ companies: sc.companies || [], branches: sc.branches || [] });
      setPlans(p || []);
      setSummary(s || {});
    }).catch(e => setErr(e.message));
  }

  useEffect(() => { load(); }, []);

  const branches = form.company_id
    ? (scope.branches || []).filter(b => String(b.company_id) === String(form.company_id))
    : (scope.branches || []);

  async function createPlan(e) {
    e.preventDefault();
    try {
      setErr(""); setMsg("");
      const res = await apiFetch("/budgeting/plans", {
        method: "POST",
        body: JSON.stringify({
          budget_code: form.budget_code,
          budget_name: form.budget_name,
          period_label: form.period_label,
          company_id: form.company_id ? Number(form.company_id) : null,
          branch_id: form.branch_id ? Number(form.branch_id) : null,
          revenue_target: Number(form.revenue_target || 0),
          expense_budget: Number(form.expense_budget || 0),
          profit_target: Number(form.profit_target || 0),
          notes: form.notes || null,
        }),
      });
      setMsg(res.message);
      setForm({
        budget_code: "", budget_name: "", period_label: "", company_id: "", branch_id: "",
        revenue_target: "", expense_budget: "", profit_target: "", notes: "",
      });
      load();
    } catch (e) {
      setErr(e.message);
    }
  }

  return (
    <>
      <div className="kpi-grid">
        <div className="kpi-card"><div>Revenue Target</div><strong>{summary.revenue_target || 0}</strong></div>
        <div className="kpi-card"><div>Actual Revenue</div><strong>{summary.actual_revenue || 0}</strong></div>
        <div className="kpi-card"><div>Profit Target</div><strong>{summary.profit_target || 0}</strong></div>
        <div className="kpi-card"><div>Actual Profit</div><strong>{summary.actual_profit || 0}</strong></div>
      </div>

      <div className="kpi-grid">
        <div className="kpi-card"><div>Revenue Variance</div><strong>{summary.revenue_variance || 0}</strong></div>
        <div className="kpi-card"><div>Expense Variance</div><strong>{summary.expense_variance || 0}</strong></div>
        <div className="kpi-card"><div>Profit Variance</div><strong>{summary.profit_variance || 0}</strong></div>
        <div className="kpi-card"><div>Plans</div><strong>{summary.plans_count || 0}</strong></div>
      </div>

      <div className="panel">
        <h3>Budget Plans</h3>
        <form className="form-grid" onSubmit={createPlan}>
          <input placeholder="Budget code" value={form.budget_code} onChange={e => setForm({ ...form, budget_code: e.target.value })} />
          <input placeholder="Budget name" value={form.budget_name} onChange={e => setForm({ ...form, budget_name: e.target.value })} />
          <input placeholder="Period label (e.g. 2026-04)" value={form.period_label} onChange={e => setForm({ ...form, period_label: e.target.value })} />
          <select value={form.company_id} onChange={e => setForm({ ...form, company_id: e.target.value, branch_id: "" })}>
            <option value="">Company</option>
            {scope.companies.map(x => <option key={x.id} value={x.id}>{x.name}</option>)}
          </select>
          <select value={form.branch_id} onChange={e => setForm({ ...form, branch_id: e.target.value })}>
            <option value="">Branch</option>
            {branches.map(x => <option key={x.id} value={x.id}>{x.name}</option>)}
          </select>
          <input placeholder="Revenue target" value={form.revenue_target} onChange={e => setForm({ ...form, revenue_target: e.target.value })} />
          <input placeholder="Expense budget" value={form.expense_budget} onChange={e => setForm({ ...form, expense_budget: e.target.value })} />
          <input placeholder="Profit target" value={form.profit_target} onChange={e => setForm({ ...form, profit_target: e.target.value })} />
          <input placeholder="Notes" value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} />
          <button className="primary-btn" type="submit">Create Budget</button>
        </form>
      </div>

      <div className="panel">
        <h3>Budget List</h3>
        <DataTable
          columns={[
            { key: "budget_code", label: "Code" },
            { key: "budget_name", label: "Name" },
            { key: "period_label", label: "Period" },
            { key: "revenue_target", label: "Revenue Target" },
            { key: "expense_budget", label: "Expense Budget" },
            { key: "profit_target", label: "Profit Target" },
          ]}
          rows={plans}
        />
      </div>

      {err && <div className="error-text">{err}</div>}
      {msg && <div className="success-text">{msg}</div>}
    </>
  );
}
