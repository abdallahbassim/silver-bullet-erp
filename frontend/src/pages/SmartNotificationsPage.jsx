import React, { useEffect, useState } from "react";
import { apiFetch } from "../api";
import DataTable from "../components/DataTable";

export default function SmartNotificationsPage() {
  const [rows, setRows] = useState([]);
  const [summary, setSummary] = useState({});
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  function load() {
    Promise.all([
      apiFetch("/smart-notifications/"),
      apiFetch("/smart-notifications/summary"),
    ]).then(([r, s]) => {
      setRows(r || []);
      setSummary(s || {});
    }).catch(e => setErr(e.message));
  }

  useEffect(() => { load(); }, []);

  async function generateNow() {
    try {
      setErr(""); setMsg("");
      const res = await apiFetch("/smart-notifications/generate", { method: "POST" });
      setMsg(`${res.message} (${res.created_count})`);
      load();
    } catch (e) {
      setErr(e.message);
    }
  }

  async function markRead(id) {
    try {
      const res = await apiFetch(`/smart-notifications/${id}/update`, {
        method: "POST",
        body: JSON.stringify({ is_read: true }),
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
        <div className="kpi-card"><div>Notifications</div><strong>{summary.notifications_count || 0}</strong></div>
        <div className="kpi-card"><div>Unread</div><strong>{summary.unread_count || 0}</strong></div>
        <div className="kpi-card"><div>Urgent</div><strong>{summary.urgent_count || 0}</strong></div>
        <div className="kpi-card"><div>High</div><strong>{summary.high_count || 0}</strong></div>
      </div>

      <div className="panel">
        <div className="header-row">
          <h3>Smart Notifications</h3>
          <button className="primary-btn" onClick={generateNow}>Generate Alerts</button>
        </div>
      </div>

      <div className="panel">
        <h3>Alert Breakdown</h3>
        <div className="kpi-grid">
          <div className="kpi-card"><div>Low Stock</div><strong>{summary.low_stock_count || 0}</strong></div>
          <div className="kpi-card"><div>Contract Expiry</div><strong>{summary.contract_expiry_count || 0}</strong></div>
          <div className="kpi-card"><div>Overdue Invoices</div><strong>{summary.overdue_invoice_count || 0}</strong></div>
          <div className="kpi-card"><div>Fleet Alerts</div><strong>{summary.fleet_alert_count || 0}</strong></div>
        </div>
      </div>

      <div className="panel">
        <h3>Notification Inbox</h3>
        <div style={{ display: "grid", gap: 10, marginBottom: 12 }}>
          {rows.slice(0, 12).map(r => (
            <div key={r.id} className="search-item">
              <div className="header-row">
                <b>{r.title}</b>
                <span>{r.priority}</span>
              </div>
              <div className="mobile-muted" style={{ marginTop: 6 }}>{r.message}</div>
              <div className="header-row" style={{ marginTop: 10 }}>
                <span>{r.notification_type}</span>
                {!r.is_read ? <button className="primary-btn" onClick={() => markRead(r.id)}>Mark Read</button> : <span>Read</span>}
              </div>
            </div>
          ))}
        </div>

        <DataTable
          columns={[
            { key: "notification_type", label: "Type" },
            { key: "title", label: "Title" },
            { key: "message", label: "Message" },
            { key: "priority", label: "Priority" },
            { key: "is_read", label: "Read" },
            { key: "created_at", label: "Created" },
          ]}
          rows={rows}
        />
      </div>

      {err && <div className="error-text">{err}</div>}
      {msg && <div className="success-text">{msg}</div>}
    </>
  );
}
