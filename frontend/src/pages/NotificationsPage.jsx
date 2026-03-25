import React, { useEffect, useState } from "react";
import { apiFetch } from "../api";
import { useTranslation } from "react-i18next";

export default function NotificationsPage() {
  const { t } = useTranslation();
  const [items, setItems] = useState([]);
  const [message, setMessage] = useState("");
  const [form, setForm] = useState({ title: "", message: "", category: "" });

  function load() {
    apiFetch("/notifications/").then(setItems).catch(() => {});
  }

  useEffect(() => {
    load();
  }, []);

  async function markRead(id) {
    await apiFetch(`/notifications/read/${id}`, { method: "POST" });
    load();
  }

  async function markAll() {
    const res = await apiFetch("/notifications/read-all", { method: "POST" });
    setMessage(res.message);
    load();
  }

  async function createSample(e) {
    e.preventDefault();
    const res = await apiFetch("/notifications/create-sample", {
      method: "POST",
      body: JSON.stringify(form),
    });
    setMessage(res.message);
    setForm({ title: "", message: "", category: "" });
    load();
  }

  return (
    <>
      <div className="grid-two">
        <div className="panel">
          <div className="header-row">
            <h3>{t("notifications")}</h3>
            <button className="secondary-btn" onClick={markAll}>{t("markAllRead")}</button>
          </div>

          <div style={{ marginTop: 12 }}>
            {items.length ? items.map((n) => (
              <div key={n.id} className="search-item" style={{ marginBottom: 8, opacity: n.is_read ? 0.72 : 1 }}>
                <div className="header-row">
                  <b>{n.title}</b>
                  {!n.is_read && <button className="secondary-btn" onClick={() => markRead(n.id)}>{t("markRead")}</button>}
                </div>
                <div style={{ color: "var(--muted-text)", marginTop: 6 }}>{n.message}</div>
                <div style={{ color: "var(--muted-text)", marginTop: 6, fontSize: 12 }}>{n.category || "-"}</div>
              </div>
            )) : <div className="table-placeholder">{t("noNotifications")}</div>}
          </div>
        </div>

        <div className="panel">
          <h3>{t("createSampleNotification")}</h3>
          <form className="form-grid" onSubmit={createSample}>
            <input placeholder={t("title")} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            <input placeholder={t("message")} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} />
            <input placeholder={t("category")} value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} />
            <button className="primary-btn" type="submit">{t("create")}</button>
          </form>
          {message && <div className="success-text" style={{ marginTop: 12 }}>{message}</div>}
        </div>
      </div>
    </>
  );
}
