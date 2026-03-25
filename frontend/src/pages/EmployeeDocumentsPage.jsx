import React, { useEffect, useState } from "react";
import { apiFetch } from "../api";
import DataTable from "../components/DataTable";

export default function EmployeeDocumentsPage() {
  const [employees, setEmployees] = useState([]);
  const [rows, setRows] = useState([]);
  const [summary, setSummary] = useState({});
  const [selectedEmployee, setSelectedEmployee] = useState("");
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [form, setForm] = useState({
    employee_id: "",
    document_type: "id_card",
    title: "",
    file_path: "",
    expiry_date: "",
    notes: "",
  });

  function load() {
    Promise.all([
      apiFetch("/employee-attendance/employees"),
      apiFetch("/employee-documents/"),
      apiFetch("/employee-documents/summary"),
    ]).then(([e, r, s]) => {
      setEmployees(e || []);
      setRows(r || []);
      setSummary(s || {});
    }).catch(e => setErr(e.message));
  }

  useEffect(() => { load(); }, []);

  async function createDocument(e) {
    e.preventDefault();
    try {
      setErr(""); setMsg("");
      const res = await apiFetch("/employee-documents/", {
        method: "POST",
        body: JSON.stringify({
          employee_id: Number(form.employee_id),
          document_type: form.document_type,
          title: form.title,
          file_path: form.file_path || null,
          expiry_date: form.expiry_date ? new Date(form.expiry_date).toISOString() : null,
          notes: form.notes || null,
        }),
      });
      setMsg(res.message);
      setForm({
        employee_id: "",
        document_type: "id_card",
        title: "",
        file_path: "",
        expiry_date: "",
        notes: "",
      });
      load();
    } catch (e) {
      setErr(e.message);
    }
  }

  async function filterEmployee() {
    try {
      const url = selectedEmployee
        ? `/employee-documents/?employee_id=${selectedEmployee}`
        : "/employee-documents/";
      const res = await apiFetch(url);
      setRows(res || []);
    } catch (e) {
      setErr(e.message);
    }
  }

  return (
    <>
      <div className="kpi-grid">
        <div className="kpi-card"><div>Documents</div><strong>{summary.documents_count || 0}</strong></div>
        <div className="kpi-card"><div>Active</div><strong>{summary.active_count || 0}</strong></div>
        <div className="kpi-card"><div>Expired</div><strong>{summary.expired_count || 0}</strong></div>
        <div className="kpi-card"><div>Archived</div><strong>{summary.archived_count || 0}</strong></div>
      </div>

      <div className="grid-two">
        <div className="panel">
          <h3>Employee Documents</h3>
          <form className="form-grid" onSubmit={createDocument}>
            <select value={form.employee_id} onChange={e => setForm({ ...form, employee_id: e.target.value })}>
              <option value="">Employee</option>
              {employees.map(emp => <option key={emp.id} value={emp.id}>{emp.employee_code} - {emp.full_name}</option>)}
            </select>
            <select value={form.document_type} onChange={e => setForm({ ...form, document_type: e.target.value })}>
              <option value="id_card">ID Card</option>
              <option value="contract">Contract</option>
              <option value="certificate">Certificate</option>
              <option value="cv">CV</option>
              <option value="license">License</option>
              <option value="other">Other</option>
            </select>
            <input placeholder="Title" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} />
            <input placeholder="File path / file name" value={form.file_path} onChange={e => setForm({ ...form, file_path: e.target.value })} />
            <input type="date" value={form.expiry_date} onChange={e => setForm({ ...form, expiry_date: e.target.value })} />
            <input placeholder="Notes" value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} />
            <button className="primary-btn" type="submit">Create Document</button>
          </form>
        </div>

        <div className="panel">
          <h3>HR File Center</h3>
          <div className="header-row" style={{ marginBottom: 12 }}>
            <select value={selectedEmployee} onChange={e => setSelectedEmployee(e.target.value)}>
              <option value="">All employees</option>
              {employees.map(emp => <option key={emp.id} value={emp.id}>{emp.full_name}</option>)}
            </select>
            <button className="secondary-btn" onClick={filterEmployee}>Filter</button>
          </div>

          <div className="table-placeholder">
            <div><b>Top Types:</b> {(summary.by_type || []).slice(0, 5).map(x => `${x.name} (${x.count})`).join(", ") || "-"}</div>
          </div>
        </div>
      </div>

      <div className="panel">
        <h3>Document List</h3>
        <DataTable
          columns={[
            { key: "employee_id", label: "Employee" },
            { key: "document_type", label: "Type" },
            { key: "title", label: "Title" },
            { key: "file_path", label: "File" },
            { key: "expiry_date", label: "Expiry" },
            { key: "status", label: "Status" },
            { key: "notes", label: "Notes" },
          ]}
          rows={rows}
        />
      </div>

      {err && <div className="error-text">{err}</div>}
      {msg && <div className="success-text">{msg}</div>}
    </>
  );
}
