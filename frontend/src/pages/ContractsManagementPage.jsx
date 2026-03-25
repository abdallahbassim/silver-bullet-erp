import React, { useEffect, useState } from "react";
import { apiFetch } from "../api";
import DataTable from "../components/DataTable";

export default function ContractsManagementPage() {
  const [customers, setCustomers] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [rows, setRows] = useState([]);
  const [renewals, setRenewals] = useState([]);
  const [summary, setSummary] = useState({});
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  const [form, setForm] = useState({
    contract_type: "customer",
    related_id: "",
    contract_number: "",
    title: "",
    start_date: "",
    end_date: "",
    value_amount: "",
    renewal_reminder_days: "30",
    file_path: "",
    notes: "",
  });

  function load() {
    Promise.all([
      apiFetch("/customers"),
      apiFetch("/suppliers"),
      apiFetch("/employee-attendance/employees"),
      apiFetch("/contracts-management/"),
      apiFetch("/contracts-management/renewals"),
      apiFetch("/contracts-management/summary"),
    ]).then(([c, s, e, r, rn, sm]) => {
      setCustomers(c || []);
      setSuppliers(s || []);
      setEmployees(e || []);
      setRows(r || []);
      setRenewals(rn || []);
      setSummary(sm || {});
    }).catch(e => setErr(e.message));
  }

  useEffect(() => { load(); }, []);

  const relatedOptions =
    form.contract_type === "customer"
      ? customers
      : form.contract_type === "supplier"
      ? suppliers
      : form.contract_type === "employee"
      ? employees
      : [];

  async function createContract(e) {
    e.preventDefault();
    try {
      setErr(""); setMsg("");
      const res = await apiFetch("/contracts-management/", {
        method: "POST",
        body: JSON.stringify({
          contract_type: form.contract_type,
          related_id: form.related_id ? Number(form.related_id) : null,
          contract_number: form.contract_number,
          title: form.title,
          start_date: form.start_date ? new Date(form.start_date).toISOString() : null,
          end_date: form.end_date ? new Date(form.end_date).toISOString() : null,
          value_amount: Number(form.value_amount || 0),
          renewal_reminder_days: Number(form.renewal_reminder_days || 30),
          file_path: form.file_path || null,
          notes: form.notes || null,
        }),
      });
      setMsg(res.message);
      setForm({
        contract_type: "customer",
        related_id: "",
        contract_number: "",
        title: "",
        start_date: "",
        end_date: "",
        value_amount: "",
        renewal_reminder_days: "30",
        file_path: "",
        notes: "",
      });
      load();
    } catch (e) {
      setErr(e.message);
    }
  }

  async function setStatus(id, status) {
    try {
      const res = await apiFetch(`/contracts-management/${id}/update`, {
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
        <div className="kpi-card"><div>Contracts</div><strong>{summary.contracts_count || 0}</strong></div>
        <div className="kpi-card"><div>Active</div><strong>{summary.active_count || 0}</strong></div>
        <div className="kpi-card"><div>Renewal Due</div><strong>{summary.renewal_due_count || 0}</strong></div>
        <div className="kpi-card"><div>Total Value</div><strong>{summary.total_value || 0}</strong></div>
      </div>

      <div className="grid-two">
        <div className="panel">
          <h3>Contracts Management</h3>
          <form className="form-grid" onSubmit={createContract}>
            <select value={form.contract_type} onChange={e => setForm({ ...form, contract_type: e.target.value, related_id: "" })}>
              <option value="customer">Customer</option>
              <option value="supplier">Supplier</option>
              <option value="employee">Employee</option>
              <option value="other">Other</option>
            </select>
            <select value={form.related_id} onChange={e => setForm({ ...form, related_id: e.target.value })}>
              <option value="">Related record</option>
              {relatedOptions.map(x => (
                <option key={x.id} value={x.id}>
                  {x.name || x.full_name || x.employee_code || `#${x.id}`}
                </option>
              ))}
            </select>
            <input placeholder="Contract number" value={form.contract_number} onChange={e => setForm({ ...form, contract_number: e.target.value })} />
            <input placeholder="Title" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} />
            <input type="date" value={form.start_date} onChange={e => setForm({ ...form, start_date: e.target.value })} />
            <input type="date" value={form.end_date} onChange={e => setForm({ ...form, end_date: e.target.value })} />
            <input placeholder="Value amount" value={form.value_amount} onChange={e => setForm({ ...form, value_amount: e.target.value })} />
            <input placeholder="Renewal reminder days" value={form.renewal_reminder_days} onChange={e => setForm({ ...form, renewal_reminder_days: e.target.value })} />
            <input placeholder="File path / file name" value={form.file_path} onChange={e => setForm({ ...form, file_path: e.target.value })} />
            <input placeholder="Notes" value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} />
            <button className="primary-btn" type="submit">Create Contract</button>
          </form>
        </div>

        <div className="panel">
          <h3>Renewal Center</h3>
          <div style={{ display: "grid", gap: 10 }}>
            {renewals.slice(0, 10).map(r => (
              <div key={r.id} className="search-item">
                <div className="header-row">
                  <b>{r.contract_number}</b>
                  <span>{r.status}</span>
                </div>
                <div className="mobile-muted" style={{ marginTop: 6 }}>
                  {r.title} | Ends: {r.end_date?.slice(0,10)}
                </div>
                <div className="header-row" style={{ marginTop: 10 }}>
                  <button className="secondary-btn" onClick={() => setStatus(r.id, "active")}>Activate</button>
                  <button className="secondary-btn" onClick={() => setStatus(r.id, "archived")}>Archive</button>
                  <button className="primary-btn" onClick={() => setStatus(r.id, "terminated")}>Terminate</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="panel">
        <h3>Contract List</h3>
        <DataTable
          columns={[
            { key: "contract_type", label: "Type" },
            { key: "contract_number", label: "Number" },
            { key: "title", label: "Title" },
            { key: "start_date", label: "Start" },
            { key: "end_date", label: "End" },
            { key: "value_amount", label: "Value" },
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
