import React, { useEffect, useState } from "react";
import { apiFetch } from "../api";
import DataTable from "../components/DataTable";

export default function AutomationEnginePage() {
  const [rules, setRules] = useState([]);
  const [logs, setLogs] = useState([]);
  const [summary, setSummary] = useState({});
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  const [form, setForm] = useState({
    rule_code: "",
    rule_name: "",
    trigger_type: "low_stock",
    action_type: "create_notification",
    notes: "",
  });

  function load() {
    Promise.all([
      apiFetch("/automation-engine/rules"),
      apiFetch("/automation-engine/logs"),
      apiFetch("/automation-engine/summary"),
    ]).then(([r, l, s]) => {
      setRules(r || []);
      setLogs(l || []);
      setSummary(s || {});
    }).catch(e => setErr(e.message));
  }

  useEffect(() => { load(); }, []);

  async function createRule(e) {
    e.preventDefault();
    const res = await apiFetch("/automation-engine/rules", {
      method: "POST",
      body: JSON.stringify(form),
    });
    setMsg(res.message);
    setForm({ rule_code: "", rule_name: "", trigger_type: "low_stock", action_type: "create_notification", notes: "" });
    load();
  }

  async function runEngine() {
    const res = await apiFetch("/automation-engine/run", { method: "POST" });
    setMsg(`${res.message} (${res.executions})`);
    load();
  }

  async function deactivateRule(id) {
    const res = await apiFetch(`/automation-engine/rules/${id}/update`, {
      method: "POST",
      body: JSON.stringify({ is_active: false }),
    });
    setMsg(res.message);
    load();
  }

  return (
    <>
      <div className="kpi-grid">
        <div className="kpi-card"><div>Rules</div><strong>{summary.rules_count || 0}</strong></div>
        <div className="kpi-card"><div>Active</div><strong>{summary.active_rules_count || 0}</strong></div>
        <div className="kpi-card"><div>Logs</div><strong>{summary.logs_count || 0}</strong></div>
        <div className="kpi-card"><div>Success</div><strong>{summary.success_count || 0}</strong></div>
      </div>

      <div className="grid-two">
        <div className="panel">
          <div className="header-row">
            <h3>Automation Rules</h3>
            <button className="primary-btn" onClick={runEngine}>Run Engine</button>
          </div>
          <form className="form-grid" onSubmit={createRule}>
            <input placeholder="Rule code" value={form.rule_code} onChange={e => setForm({ ...form, rule_code: e.target.value })} />
            <input placeholder="Rule name" value={form.rule_name} onChange={e => setForm({ ...form, rule_name: e.target.value })} />
            <select value={form.trigger_type} onChange={e => setForm({ ...form, trigger_type: e.target.value })}>
              <option value="low_stock">Low Stock</option>
              <option value="overdue_receivable">Overdue Receivable</option>
              <option value="lead_won">Lead Won</option>
            </select>
            <select value={form.action_type} onChange={e => setForm({ ...form, action_type: e.target.value })}>
              <option value="create_notification">Create Notification</option>
              <option value="create_purchase_request">Create Purchase Request</option>
              <option value="create_sales_followup">Create Sales Follow-up</option>
            </select>
            <input placeholder="Notes" value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} />
            <button className="primary-btn" type="submit">Create Rule</button>
          </form>
        </div>

        <div className="panel">
          <h3>Rules List</h3>
          <div style={{ display: "grid", gap: 10 }}>
            {rules.slice(0, 10).map(r => (
              <div key={r.id} className="search-item">
                <div className="header-row">
                  <b>{r.rule_code} - {r.rule_name}</b>
                  <span>{r.is_active ? "active" : "inactive"}</span>
                </div>
                <div className="mobile-muted" style={{ marginTop: 6 }}>
                  Trigger: {r.trigger_type} | Action: {r.action_type}
                </div>
                <div className="header-row" style={{ marginTop: 10 }}>
                  <button className="primary-btn" onClick={() => deactivateRule(r.id)}>Deactivate</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="panel">
        <h3>Execution Logs</h3>
        <DataTable
          columns={[
            { key: "rule_id", label: "Rule" },
            { key: "reference_type", label: "Reference Type" },
            { key: "reference_id", label: "Reference ID" },
            { key: "status", label: "Status" },
            { key: "message", label: "Message" },
            { key: "created_at", label: "Created" },
          ]}
          rows={logs}
        />
      </div>

      {err && <div className="error-text">{err}</div>}
      {msg && <div className="success-text">{msg}</div>}
    </>
  );
}
