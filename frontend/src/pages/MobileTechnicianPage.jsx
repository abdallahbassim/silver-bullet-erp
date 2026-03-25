import React, { useEffect, useState } from "react";
import { apiFetch } from "../api";
import DataTable from "../components/DataTable";

export default function MobileTechnicianPage() {
  const [serviceOrders, setServiceOrders] = useState([]);
  const [rows, setRows] = useState([]);
  const [summary, setSummary] = useState({});
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  const [form, setForm] = useState({
    task_code: "",
    service_order_id: "",
    technician_name: "",
    title: "",
    description: "",
    location_text: "",
  });

  function load() {
    Promise.all([
      apiFetch("/service-orders/"),
      apiFetch("/mobile-technician/tasks"),
      apiFetch("/mobile-technician/summary"),
    ]).then(([s, r, sm]) => {
      setServiceOrders(s || []);
      setRows(r || []);
      setSummary(sm || {});
    }).catch(e => setErr(e.message));
  }

  useEffect(() => { load(); }, []);

  async function createTask(e) {
    e.preventDefault();
    try {
      setErr(""); setMsg("");
      const res = await apiFetch("/mobile-technician/tasks", {
        method: "POST",
        body: JSON.stringify({
          task_code: form.task_code,
          service_order_id: form.service_order_id ? Number(form.service_order_id) : null,
          technician_name: form.technician_name,
          title: form.title,
          description: form.description || null,
          location_text: form.location_text || null,
        }),
      });
      setMsg(res.message);
      setForm({ task_code: "", service_order_id: "", technician_name: "", title: "", description: "", location_text: "" });
      load();
    } catch (e) {
      setErr(e.message);
    }
  }

  async function setStatus(id, status) {
    try {
      const res = await apiFetch(`/mobile-technician/tasks/${id}/update`, {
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
        <div className="kpi-card"><div>Tasks</div><strong>{summary.tasks_count || 0}</strong></div>
        <div className="kpi-card"><div>Assigned</div><strong>{summary.assigned_count || 0}</strong></div>
        <div className="kpi-card"><div>On Site</div><strong>{summary.on_site_count || 0}</strong></div>
        <div className="kpi-card"><div>Completed</div><strong>{summary.completed_count || 0}</strong></div>
      </div>

      <div className="grid-two">
        <div className="panel">
          <h3>Technician Mobile Tasks</h3>
          <form className="form-grid" onSubmit={createTask}>
            <input placeholder="Task code" value={form.task_code} onChange={e => setForm({ ...form, task_code: e.target.value })} />
            <select value={form.service_order_id} onChange={e => setForm({ ...form, service_order_id: e.target.value })}>
              <option value="">Service order</option>
              {serviceOrders.map(x => <option key={x.id} value={x.id}>{x.service_code}</option>)}
            </select>
            <input placeholder="Technician name" value={form.technician_name} onChange={e => setForm({ ...form, technician_name: e.target.value })} />
            <input placeholder="Title" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} />
            <input placeholder="Description" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
            <input placeholder="Location" value={form.location_text} onChange={e => setForm({ ...form, location_text: e.target.value })} />
            <button className="primary-btn" type="submit">Create Task</button>
          </form>
        </div>

        <div className="panel">
          <h3>Technician Workflow</h3>
          <div style={{ display: "grid", gap: 10 }}>
            {rows.slice(0, 12).map(r => (
              <div key={r.id} className="search-item">
                <div className="header-row">
                  <b>{r.task_code} - {r.title}</b>
                  <span>{r.status}</span>
                </div>
                <div className="mobile-muted" style={{ marginTop: 6 }}>
                  Tech: {r.technician_name} | Service Order: {r.service_order_id || "-"} | Location: {r.location_text || "-"}
                </div>
                <div className="header-row" style={{ marginTop: 10 }}>
                  <button className="secondary-btn" onClick={() => setStatus(r.id, "accepted")}>Accept</button>
                  <button className="secondary-btn" onClick={() => setStatus(r.id, "on_site")}>On Site</button>
                  <button className="secondary-btn" onClick={() => setStatus(r.id, "paused")}>Pause</button>
                  <button className="primary-btn" onClick={() => setStatus(r.id, "completed")}>Complete</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="panel">
        <h3>Task List</h3>
        <DataTable
          columns={[
            { key: "task_code", label: "Code" },
            { key: "service_order_id", label: "Service Order" },
            { key: "technician_name", label: "Technician" },
            { key: "title", label: "Title" },
            { key: "status", label: "Status" },
            { key: "checkin_time", label: "Check-In" },
            { key: "checkout_time", label: "Check-Out" },
          ]}
          rows={rows}
        />
      </div>

      {err && <div className="error-text">{err}</div>}
      {msg && <div className="success-text">{msg}</div>}
    </>
  );
}
