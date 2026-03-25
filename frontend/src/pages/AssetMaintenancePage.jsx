import React, { useEffect, useState } from "react";
import { apiFetch } from "../api";
import DataTable from "../components/DataTable";

export default function AssetMaintenancePage() {
  const [scope, setScope] = useState({ companies: [], branches: [] });
  const [assets, setAssets] = useState([]);
  const [plans, setPlans] = useState([]);
  const [logs, setLogs] = useState([]);
  const [summary, setSummary] = useState({});
  const [selectedPlan, setSelectedPlan] = useState("");
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  const [planForm, setPlanForm] = useState({
    asset_name: "",
    fixed_asset_id: "",
    company_id: "",
    branch_id: "",
    maintenance_type: "preventive",
    frequency_days: "30",
    next_due_date: "",
    assigned_to: "",
    notes: "",
  });

  const [logForm, setLogForm] = useState({
    maintenance_plan_id: "",
    performed_date: "",
    technician_name: "",
    cost: "",
    result_status: "done",
    notes: "",
    next_due_date: "",
  });

  function load() {
    Promise.all([
      apiFetch("/scope/options"),
      apiFetch("/fixed-assets/"),
      apiFetch("/asset-maintenance/plans"),
      apiFetch("/asset-maintenance/logs"),
      apiFetch("/asset-maintenance/summary"),
    ]).then(([sc, a, p, l, s]) => {
      setScope({ companies: sc.companies || [], branches: sc.branches || [] });
      setAssets(a || []);
      setPlans(p || []);
      setLogs(l || []);
      setSummary(s || {});
    }).catch(e => setErr(e.message));
  }

  useEffect(() => { load(); }, []);

  const branches = planForm.company_id
    ? (scope.branches || []).filter(b => String(b.company_id) === String(planForm.company_id))
    : (scope.branches || []);

  async function createPlan(e) {
    e.preventDefault();
    try {
      setErr(""); setMsg("");
      const res = await apiFetch("/asset-maintenance/plans", {
        method: "POST",
        body: JSON.stringify({
          asset_name: planForm.asset_name,
          fixed_asset_id: planForm.fixed_asset_id ? Number(planForm.fixed_asset_id) : null,
          company_id: planForm.company_id ? Number(planForm.company_id) : null,
          branch_id: planForm.branch_id ? Number(planForm.branch_id) : null,
          maintenance_type: planForm.maintenance_type,
          frequency_days: Number(planForm.frequency_days || 30),
          next_due_date: planForm.next_due_date ? new Date(planForm.next_due_date).toISOString() : null,
          assigned_to: planForm.assigned_to || null,
          notes: planForm.notes || null,
        }),
      });
      setMsg(res.message);
      setPlanForm({
        asset_name: "", fixed_asset_id: "", company_id: "", branch_id: "", maintenance_type: "preventive",
        frequency_days: "30", next_due_date: "", assigned_to: "", notes: "",
      });
      load();
    } catch (e) {
      setErr(e.message);
    }
  }

  async function createLog(e) {
    e.preventDefault();
    try {
      setErr(""); setMsg("");
      const res = await apiFetch("/asset-maintenance/logs", {
        method: "POST",
        body: JSON.stringify({
          maintenance_plan_id: Number(logForm.maintenance_plan_id),
          performed_date: new Date(logForm.performed_date).toISOString(),
          technician_name: logForm.technician_name || null,
          cost: Number(logForm.cost || 0),
          result_status: logForm.result_status,
          notes: logForm.notes || null,
          next_due_date: logForm.next_due_date ? new Date(logForm.next_due_date).toISOString() : null,
        }),
      });
      setMsg(res.message);
      setLogForm({
        maintenance_plan_id: "", performed_date: "", technician_name: "", cost: "",
        result_status: "done", notes: "", next_due_date: "",
      });
      load();
    } catch (e) {
      setErr(e.message);
    }
  }

  async function filterLogsByPlan() {
    try {
      const url = selectedPlan ? `/asset-maintenance/logs?maintenance_plan_id=${selectedPlan}` : "/asset-maintenance/logs";
      const res = await apiFetch(url);
      setLogs(res || []);
    } catch (e) {
      setErr(e.message);
    }
  }

  return (
    <>
      <div className="kpi-grid">
        <div className="kpi-card"><div>Plans</div><strong>{summary.plans_count || 0}</strong></div>
        <div className="kpi-card"><div>Active</div><strong>{summary.active_plans || 0}</strong></div>
        <div className="kpi-card"><div>Overdue</div><strong>{summary.overdue_plans || 0}</strong></div>
        <div className="kpi-card"><div>Total Cost</div><strong>{summary.total_cost || 0}</strong></div>
      </div>

      <div className="grid-two">
        <div className="panel">
          <h3>Maintenance Plans</h3>
          <form className="form-grid" onSubmit={createPlan}>
            <input placeholder="Asset name" value={planForm.asset_name} onChange={e => setPlanForm({ ...planForm, asset_name: e.target.value })} />
            <select value={planForm.fixed_asset_id} onChange={e => setPlanForm({ ...planForm, fixed_asset_id: e.target.value })}>
              <option value="">Fixed asset</option>
              {assets.map(a => <option key={a.id} value={a.id}>{a.asset_code} - {a.name}</option>)}
            </select>
            <select value={planForm.company_id} onChange={e => setPlanForm({ ...planForm, company_id: e.target.value, branch_id: "" })}>
              <option value="">Company</option>
              {scope.companies.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <select value={planForm.branch_id} onChange={e => setPlanForm({ ...planForm, branch_id: e.target.value })}>
              <option value="">Branch</option>
              {branches.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
            <select value={planForm.maintenance_type} onChange={e => setPlanForm({ ...planForm, maintenance_type: e.target.value })}>
              <option value="preventive">Preventive</option>
              <option value="corrective">Corrective</option>
              <option value="inspection">Inspection</option>
            </select>
            <input placeholder="Frequency days" value={planForm.frequency_days} onChange={e => setPlanForm({ ...planForm, frequency_days: e.target.value })} />
            <input type="date" value={planForm.next_due_date} onChange={e => setPlanForm({ ...planForm, next_due_date: e.target.value })} />
            <input placeholder="Assigned to" value={planForm.assigned_to} onChange={e => setPlanForm({ ...planForm, assigned_to: e.target.value })} />
            <input placeholder="Notes" value={planForm.notes} onChange={e => setPlanForm({ ...planForm, notes: e.target.value })} />
            <button className="primary-btn" type="submit">Create Plan</button>
          </form>
        </div>

        <div className="panel">
          <h3>Maintenance Logs</h3>
          <form className="form-grid" onSubmit={createLog}>
            <select value={logForm.maintenance_plan_id} onChange={e => setLogForm({ ...logForm, maintenance_plan_id: e.target.value })}>
              <option value="">Maintenance plan</option>
              {plans.map(p => <option key={p.id} value={p.id}>{p.asset_name}</option>)}
            </select>
            <input type="date" value={logForm.performed_date} onChange={e => setLogForm({ ...logForm, performed_date: e.target.value })} />
            <input placeholder="Technician name" value={logForm.technician_name} onChange={e => setLogForm({ ...logForm, technician_name: e.target.value })} />
            <input placeholder="Cost" value={logForm.cost} onChange={e => setLogForm({ ...logForm, cost: e.target.value })} />
            <select value={logForm.result_status} onChange={e => setLogForm({ ...logForm, result_status: e.target.value })}>
              <option value="done">Done</option>
              <option value="delayed">Delayed</option>
              <option value="issue_found">Issue Found</option>
            </select>
            <input type="date" value={logForm.next_due_date} onChange={e => setLogForm({ ...logForm, next_due_date: e.target.value })} />
            <input placeholder="Notes" value={logForm.notes} onChange={e => setLogForm({ ...logForm, notes: e.target.value })} />
            <button className="primary-btn" type="submit">Create Log</button>
          </form>

          <div className="header-row" style={{ marginTop: 16 }}>
            <select value={selectedPlan} onChange={e => setSelectedPlan(e.target.value)}>
              <option value="">All plans</option>
              {plans.map(p => <option key={p.id} value={p.id}>{p.asset_name}</option>)}
            </select>
            <button className="secondary-btn" onClick={filterLogsByPlan}>Filter Logs</button>
          </div>
        </div>
      </div>

      <div className="panel">
        <h3>Maintenance Plan List</h3>
        <DataTable
          columns={[
            { key: "asset_name", label: "Asset" },
            { key: "maintenance_type", label: "Type" },
            { key: "frequency_days", label: "Frequency" },
            { key: "next_due_date", label: "Next Due" },
            { key: "assigned_to", label: "Assigned To" },
            { key: "status", label: "Status" },
          ]}
          rows={plans}
        />
      </div>

      <div className="panel">
        <h3>Maintenance Log List</h3>
        <DataTable
          columns={[
            { key: "maintenance_plan_id", label: "Plan" },
            { key: "performed_date", label: "Performed" },
            { key: "technician_name", label: "Technician" },
            { key: "cost", label: "Cost" },
            { key: "result_status", label: "Result" },
            { key: "next_due_date", label: "Next Due" },
          ]}
          rows={logs}
        />
      </div>

      {err && <div className="error-text">{err}</div>}
      {msg && <div className="success-text">{msg}</div>}
    </>
  );
}
