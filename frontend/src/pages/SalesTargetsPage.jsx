import React, { useEffect, useState } from "react";
import { apiFetch } from "../api";
import DataTable from "../components/DataTable";

export default function SalesTargetsPage() {
  const [scope, setScope] = useState({ companies: [], branches: [] });
  const [users, setUsers] = useState([]);
  const [rows, setRows] = useState([]);
  const [summary, setSummary] = useState({});
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  const [form, setForm] = useState({
    target_name: "",
    company_id: "",
    branch_id: "",
    user_id: "",
    target_period: "monthly",
    period_label: "",
    target_amount: "",
    notes: "",
  });

  function load() {
    Promise.all([
      apiFetch("/scope/options"),
      apiFetch("/users"),
      apiFetch("/sales-targets/"),
      apiFetch("/sales-targets/summary"),
    ]).then(([sc, u, r, s]) => {
      setScope({ companies: sc.companies || [], branches: sc.branches || [] });
      setUsers(u || []);
      setRows(r || []);
      setSummary(s || {});
    }).catch(e => setErr(e.message));
  }

  useEffect(() => { load(); }, []);

  const branches = form.company_id
    ? (scope.branches || []).filter(b => String(b.company_id) === String(form.company_id))
    : (scope.branches || []);

  async function createTarget(e) {
    e.preventDefault();
    try {
      setErr(""); setMsg("");
      const res = await apiFetch("/sales-targets/", {
        method: "POST",
        body: JSON.stringify({
          target_name: form.target_name,
          company_id: form.company_id ? Number(form.company_id) : null,
          branch_id: form.branch_id ? Number(form.branch_id) : null,
          user_id: form.user_id ? Number(form.user_id) : null,
          target_period: form.target_period,
          period_label: form.period_label,
          target_amount: Number(form.target_amount || 0),
          notes: form.notes || null,
        }),
      });
      setMsg(res.message);
      setForm({
        target_name: "",
        company_id: "",
        branch_id: "",
        user_id: "",
        target_period: "monthly",
        period_label: "",
        target_amount: "",
        notes: "",
      });
      load();
    } catch (e) {
      setErr(e.message);
    }
  }

  async function markAchieved(id, targetAmount) {
    try {
      const res = await apiFetch(`/sales-targets/${id}/update`, {
        method: "POST",
        body: JSON.stringify({ achieved_amount: Number(targetAmount), status: "achieved" }),
      });
      setMsg(res.message);
      load();
    } catch (e) {
      setErr(e.message);
    }
  }

  async function markMissed(id) {
    try {
      const res = await apiFetch(`/sales-targets/${id}/update`, {
        method: "POST",
        body: JSON.stringify({ status: "missed" }),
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
        <div className="kpi-card"><div>Targets</div><strong>{summary.targets_count || 0}</strong></div>
        <div className="kpi-card"><div>Target Total</div><strong>{summary.target_total || 0}</strong></div>
        <div className="kpi-card"><div>Achieved Total</div><strong>{summary.achieved_total || 0}</strong></div>
        <div className="kpi-card"><div>Overall %</div><strong>{summary.overall_percent || 0}%</strong></div>
      </div>

      <div className="grid-two">
        <div className="panel">
          <h3>Sales Targets</h3>
          <form className="form-grid" onSubmit={createTarget}>
            <input placeholder="Target name" value={form.target_name} onChange={e => setForm({ ...form, target_name: e.target.value })} />
            <select value={form.company_id} onChange={e => setForm({ ...form, company_id: e.target.value, branch_id: "" })}>
              <option value="">Company</option>
              {scope.companies.map(x => <option key={x.id} value={x.id}>{x.name}</option>)}
            </select>
            <select value={form.branch_id} onChange={e => setForm({ ...form, branch_id: e.target.value })}>
              <option value="">Branch</option>
              {branches.map(x => <option key={x.id} value={x.id}>{x.name}</option>)}
            </select>
            <select value={form.user_id} onChange={e => setForm({ ...form, user_id: e.target.value })}>
              <option value="">User</option>
              {users.map(x => <option key={x.id} value={x.id}>{x.username || x.name || ("User " + x.id)}</option>)}
            </select>
            <select value={form.target_period} onChange={e => setForm({ ...form, target_period: e.target.value })}>
              <option value="monthly">Monthly</option>
              <option value="quarterly">Quarterly</option>
              <option value="yearly">Yearly</option>
            </select>
            <input placeholder="Period label (e.g. 2026-04)" value={form.period_label} onChange={e => setForm({ ...form, period_label: e.target.value })} />
            <input placeholder="Target amount" value={form.target_amount} onChange={e => setForm({ ...form, target_amount: e.target.value })} />
            <input placeholder="Notes" value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} />
            <button className="primary-btn" type="submit">Create Target</button>
          </form>
        </div>

        <div className="panel">
          <h3>Target Actions</h3>
          <div style={{ display: "grid", gap: 10 }}>
            {rows.slice(0, 10).map(r => (
              <div key={r.id} className="search-item">
                <div className="header-row">
                  <b>{r.target_name}</b>
                  <span>{r.status}</span>
                </div>
                <div className="mobile-muted" style={{ marginTop: 6 }}>
                  {r.period_label} | Target: {r.target_amount} | Achieved: {r.achieved_amount} | {r.achievement_percent}%
                </div>
                <div className="header-row" style={{ marginTop: 10 }}>
                  <button className="secondary-btn" onClick={() => markAchieved(r.id, r.target_amount)}>Mark Achieved</button>
                  <button className="primary-btn" onClick={() => markMissed(r.id)}>Mark Missed</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="panel">
        <h3>Sales Target List</h3>
        <DataTable
          columns={[
            { key: "target_name", label: "Target" },
            { key: "target_period", label: "Period Type" },
            { key: "period_label", label: "Period" },
            { key: "target_amount", label: "Target Amount" },
            { key: "achieved_amount", label: "Achieved Amount" },
            { key: "achievement_percent", label: "Achievement %" },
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
