import React, { useEffect, useState } from "react";
import { apiFetch } from "../api";
import DataTable from "../components/DataTable";
import { useTranslation } from "react-i18next";

export default function CrmFollowupsPage() {
  const { t } = useTranslation();
  const [customers, setCustomers] = useState([]);
  const [rows, setRows] = useState([]);
  const [summary, setSummary] = useState({});
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    customer_id: "",
    title: "",
    note: "",
    status: "open",
    priority: "normal",
    followup_date: "",
  });

  function loadAll() {
    Promise.all([
      apiFetch("/customers"),
      apiFetch("/crm-followups/"),
      apiFetch("/crm-followups/summary"),
    ])
      .then(([c, r, s]) => {
        setCustomers(c || []);
        setRows(r || []);
        setSummary(s || {});
      })
      .catch((err) => setError(err.message));
  }

  useEffect(() => { loadAll(); }, []);

  async function createFollowup(e) {
    e.preventDefault();
    try {
      setError(""); setMessage("");
      const res = await apiFetch("/crm-followups/", {
        method: "POST",
        body: JSON.stringify({
          customer_id: Number(form.customer_id),
          title: form.title,
          note: form.note || null,
          status: form.status,
          priority: form.priority,
          followup_date: form.followup_date ? new Date(form.followup_date).toISOString() : null,
        }),
      });
      setMessage(res.message);
      setForm({
        customer_id: "",
        title: "",
        note: "",
        status: "open",
        priority: "normal",
        followup_date: "",
      });
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  }

  async function markDone(id) {
    try {
      const res = await apiFetch(`/crm-followups/${id}/update`, {
        method: "POST",
        body: JSON.stringify({ status: "done" }),
      });
      setMessage(res.message);
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  }

  async function markLost(id) {
    try {
      const res = await apiFetch(`/crm-followups/${id}/update`, {
        method: "POST",
        body: JSON.stringify({ status: "lost" }),
      });
      setMessage(res.message);
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <>
      <div className="kpi-grid">
        <div className="kpi-card"><div>{t("open")}</div><strong>{summary.open_count || 0}</strong></div>
        <div className="kpi-card"><div>{t("dueToday")}</div><strong>{summary.due_today_count || 0}</strong></div>
        <div className="kpi-card"><div>{t("overdue")}</div><strong>{summary.overdue_count || 0}</strong></div>
        <div className="kpi-card"><div>{t("highPriority")}</div><strong>{summary.high_priority_count || 0}</strong></div>
      </div>

      <div className="grid-two">
        <div className="panel">
          <h3>{t("crmFollowups")}</h3>
          <form className="form-grid" onSubmit={createFollowup}>
            <select value={form.customer_id} onChange={(e) => setForm({ ...form, customer_id: e.target.value })}>
              <option value="">{t("customer")}</option>
              {customers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <input placeholder={t("title")} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            <input placeholder={t("note")} value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} />
            <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
              <option value="open">{t("open")}</option>
              <option value="done">{t("done")}</option>
              <option value="lost">{t("lost")}</option>
            </select>
            <select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}>
              <option value="low">{t("low")}</option>
              <option value="normal">{t("normal")}</option>
              <option value="high">{t("high")}</option>
            </select>
            <input type="datetime-local" value={form.followup_date} onChange={(e) => setForm({ ...form, followup_date: e.target.value })} />
            <button className="primary-btn" type="submit">{t("createFollowup")}</button>
          </form>
        </div>

        <div className="panel">
          <h3>{t("followupActions")}</h3>
          <div style={{ display: "grid", gap: 10 }}>
            {rows.slice(0, 10).map((r) => (
              <div key={r.id} className="search-item">
                <div className="header-row">
                  <b>#{r.id} — {r.title}</b>
                  <span>{r.status}</span>
                </div>
                <div style={{ color: "var(--muted-text)", marginTop: 6 }}>{r.note || "-"}</div>
                <div className="header-row" style={{ marginTop: 10 }}>
                  <button className="primary-btn" onClick={() => markDone(r.id)}>{t("markDone")}</button>
                  <button className="secondary-btn" onClick={() => markLost(r.id)}>{t("markLost")}</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="panel">
        <h3>{t("followupList")}</h3>
        <DataTable
          columns={[
            { key: "customer_id", label: t("customer") },
            { key: "title", label: t("title") },
            { key: "status", label: t("status") },
            { key: "priority", label: t("priority") },
            { key: "followup_date", label: t("followupDate") },
            { key: "note", label: t("note") },
          ]}
          rows={rows}
        />
      </div>

      {error && <div className="error-text">{error}</div>}
      {message && <div className="success-text">{message}</div>}
    </>
  );
}
