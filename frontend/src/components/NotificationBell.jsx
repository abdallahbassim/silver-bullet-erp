import React, { useEffect, useState } from "react";
import { apiFetch } from "../api";
import { useTranslation } from "react-i18next";

export default function NotificationBell() {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [count, setCount] = useState(0);
  const [items, setItems] = useState([]);

  function load() {
    apiFetch("/notifications/unread-count").then((d) => setCount(d.count || 0)).catch(() => {});
    apiFetch("/notifications/").then((d) => setItems(d || [])).catch(() => {});
  }

  useEffect(() => {
    load();
  }, []);

  async function markRead(id) {
    await apiFetch(`/notifications/read/${id}`, { method: "POST" });
    load();
  }

  async function markAll() {
    await apiFetch("/notifications/read-all", { method: "POST" });
    load();
  }

  return (
    <div style={{ position: "relative" }}>
      <button className="secondary-btn" onClick={() => { setOpen(!open); if (!open) load(); }}>
        🔔 {count > 0 ? `(${count})` : ""}
      </button>

      {open && (
        <div className="panel" style={{ position: "absolute", top: 48, right: 0, width: 360, zIndex: 30 }}>
          <div className="header-row" style={{ marginBottom: 12 }}>
            <b>{t("notifications")}</b>
            <button className="secondary-btn" onClick={markAll}>{t("markAllRead")}</button>
          </div>

          <div style={{ maxHeight: 360, overflow: "auto" }}>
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
      )}
    </div>
  );
}
