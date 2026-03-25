import React, { useEffect, useState } from "react";
import { apiFetch } from "../api";
import DataTable from "../components/DataTable";

export default function CostCentersPage() {
  const [scope, setScope] = useState({ companies: [], branches: [] });
  const [centers, setCenters] = useState([]);
  const [entries, setEntries] = useState([]);
  const [summary, setSummary] = useState({});
  const [selectedCenter, setSelectedCenter] = useState("");
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  const [centerForm, setCenterForm] = useState({
    code: "",
    name: "",
    company_id: "",
    branch_id: "",
    manager_name: "",
    notes: "",
  });

  const [entryForm, setEntryForm] = useState({
    cost_center_id: "",
    entry_date: "",
    entry_type: "expense",
    amount: "",
    reference_type: "",
    reference_id: "",
    description: "",
  });

  function load() {
    Promise.all([
      apiFetch("/scope/options"),
      apiFetch("/cost-centers/"),
      apiFetch("/cost-centers/entries"),
      apiFetch("/cost-centers/summary"),
    ]).then(([sc, c, e, s]) => {
      setScope({ companies: sc.companies || [], branches: sc.branches || [] });
      setCenters(c || []);
      setEntries(e || []);
      setSummary(s || {});
    }).catch(e => setErr(e.message));
  }

  useEffect(() => { load(); }, []);

  const branches = centerForm.company_id
    ? (scope.branches || []).filter(b => String(b.company_id) === String(centerForm.company_id))
    : (scope.branches || []);

  async function createCenter(e) {
    e.preventDefault();
    try {
      setErr(""); setMsg("");
      const res = await apiFetch("/cost-centers/", {
        method: "POST",
        body: JSON.stringify({
          code: centerForm.code,
          name: centerForm.name,
          company_id: centerForm.company_id ? Number(centerForm.company_id) : null,
          branch_id: centerForm.branch_id ? Number(centerForm.branch_id) : null,
          manager_name: centerForm.manager_name || null,
          notes: centerForm.notes || null,
        }),
      });
      setMsg(res.message);
      setCenterForm({ code: "", name: "", company_id: "", branch_id: "", manager_name: "", notes: "" });
      load();
    } catch (e) {
      setErr(e.message);
    }
  }

  async function createEntry(e) {
    e.preventDefault();
    try {
      setErr(""); setMsg("");
      const res = await apiFetch("/cost-centers/entries", {
        method: "POST",
        body: JSON.stringify({
          cost_center_id: Number(entryForm.cost_center_id),
          entry_date: new Date(entryForm.entry_date).toISOString(),
          entry_type: entryForm.entry_type,
          amount: Number(entryForm.amount),
          reference_type: entryForm.reference_type || null,
          reference_id: entryForm.reference_id ? Number(entryForm.reference_id) : null,
          description: entryForm.description || null,
        }),
      });
      setMsg(res.message);
      setEntryForm({
        cost_center_id: "", entry_date: "", entry_type: "expense", amount: "",
        reference_type: "", reference_id: "", description: "",
      });
      load();
    } catch (e) {
      setErr(e.message);
    }
  }

  async function filterEntries() {
    try {
      const url = selectedCenter ? `/cost-centers/entries?cost_center_id=${selectedCenter}` : "/cost-centers/entries";
      const res = await apiFetch(url);
      setEntries(res || []);
    } catch (e) {
      setErr(e.message);
    }
  }

  async function setStatus(id, status) {
    try {
      const res = await apiFetch(`/cost-centers/${id}/update`, {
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
        <div className="kpi-card"><div>Cost Centers</div><strong>{summary.cost_centers_count || 0}</strong></div>
        <div className="kpi-card"><div>Expenses</div><strong>{summary.expense_total || 0}</strong></div>
        <div className="kpi-card"><div>Revenue</div><strong>{summary.revenue_total || 0}</strong></div>
        <div className="kpi-card"><div>Net</div><strong>{summary.net_total || 0}</strong></div>
      </div>

      <div className="grid-two">
        <div className="panel">
          <h3>Cost Centers</h3>
          <form className="form-grid" onSubmit={createCenter}>
            <input placeholder="Code" value={centerForm.code} onChange={e => setCenterForm({ ...centerForm, code: e.target.value })} />
            <input placeholder="Name" value={centerForm.name} onChange={e => setCenterForm({ ...centerForm, name: e.target.value })} />
            <select value={centerForm.company_id} onChange={e => setCenterForm({ ...centerForm, company_id: e.target.value, branch_id: "" })}>
              <option value="">Company</option>
              {scope.companies.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <select value={centerForm.branch_id} onChange={e => setCenterForm({ ...centerForm, branch_id: e.target.value })}>
              <option value="">Branch</option>
              {branches.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
            <input placeholder="Manager name" value={centerForm.manager_name} onChange={e => setCenterForm({ ...centerForm, manager_name: e.target.value })} />
            <input placeholder="Notes" value={centerForm.notes} onChange={e => setCenterForm({ ...centerForm, notes: e.target.value })} />
            <button className="primary-btn" type="submit">Create Cost Center</button>
          </form>
        </div>

        <div className="panel">
          <h3>Cost Center Entries</h3>
          <form className="form-grid" onSubmit={createEntry}>
            <select value={entryForm.cost_center_id} onChange={e => setEntryForm({ ...entryForm, cost_center_id: e.target.value })}>
              <option value="">Cost center</option>
              {centers.map(c => <option key={c.id} value={c.id}>{c.code} - {c.name}</option>)}
            </select>
            <input type="date" value={entryForm.entry_date} onChange={e => setEntryForm({ ...entryForm, entry_date: e.target.value })} />
            <select value={entryForm.entry_type} onChange={e => setEntryForm({ ...entryForm, entry_type: e.target.value })}>
              <option value="expense">Expense</option>
              <option value="revenue">Revenue</option>
              <option value="allocation">Allocation</option>
            </select>
            <input placeholder="Amount" value={entryForm.amount} onChange={e => setEntryForm({ ...entryForm, amount: e.target.value })} />
            <input placeholder="Reference type" value={entryForm.reference_type} onChange={e => setEntryForm({ ...entryForm, reference_type: e.target.value })} />
            <input placeholder="Reference ID" value={entryForm.reference_id} onChange={e => setEntryForm({ ...entryForm, reference_id: e.target.value })} />
            <input placeholder="Description" value={entryForm.description} onChange={e => setEntryForm({ ...entryForm, description: e.target.value })} />
            <button className="primary-btn" type="submit">Create Entry</button>
          </form>

          <div className="header-row" style={{ marginTop: 16 }}>
            <select value={selectedCenter} onChange={e => setSelectedCenter(e.target.value)}>
              <option value="">All centers</option>
              {centers.map(c => <option key={c.id} value={c.id}>{c.code}</option>)}
            </select>
            <button className="secondary-btn" onClick={filterEntries}>Filter Entries</button>
          </div>
        </div>
      </div>

      <div className="panel">
        <h3>Cost Center Actions</h3>
        <div style={{ display: "grid", gap: 10, marginBottom: 12 }}>
          {centers.slice(0, 10).map(c => (
            <div key={c.id} className="search-item">
              <div className="header-row">
                <b>{c.code} - {c.name}</b>
                <span>{c.status}</span>
              </div>
              <div className="mobile-muted" style={{ marginTop: 6 }}>
                Manager: {c.manager_name || "-"}
              </div>
              <div className="header-row" style={{ marginTop: 10 }}>
                <button className="secondary-btn" onClick={() => setStatus(c.id, "active")}>Active</button>
                <button className="primary-btn" onClick={() => setStatus(c.id, "inactive")}>Inactive</button>
              </div>
            </div>
          ))}
        </div>

        <DataTable
          columns={[
            { key: "code", label: "Code" },
            { key: "name", label: "Name" },
            { key: "manager_name", label: "Manager" },
            { key: "status", label: "Status" },
          ]}
          rows={centers}
        />
      </div>

      <div className="panel">
        <h3>Entry List</h3>
        <DataTable
          columns={[
            { key: "cost_center_id", label: "Center" },
            { key: "entry_date", label: "Date" },
            { key: "entry_type", label: "Type" },
            { key: "amount", label: "Amount" },
            { key: "reference_type", label: "Reference Type" },
            { key: "reference_id", label: "Reference ID" },
            { key: "description", label: "Description" },
          ]}
          rows={entries}
        />
      </div>

      {err && <div className="error-text">{err}</div>}
      {msg && <div className="success-text">{msg}</div>}
    </>
  );
}
