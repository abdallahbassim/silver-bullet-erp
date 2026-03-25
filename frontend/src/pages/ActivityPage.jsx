import React, { useState } from "react";
import { apiFetch } from "../api";
import DataTable from "../components/DataTable";
import { useTranslation } from "react-i18next";

export default function ActivityPage() {
  const { t } = useTranslation();
  const [username, setUsername] = useState("");
  const [rows, setRows] = useState([]);
  const [error, setError] = useState("");

  async function load() {
    try {
      setError("");
      const qs = new URLSearchParams();
      if (username) qs.set("username", username);
      const data = await apiFetch(`/audit/logs${qs.toString() ? "?" + qs.toString() : ""}`);
      setRows(data);
    } catch (err) {
      setError(err.message);
    }
  }

  const grouped = rows.reduce((acc, row) => {
    acc[row.username || "unknown"] = (acc[row.username || "unknown"] || 0) + 1
    return acc
  }, {})

  const summaryRows = Object.entries(grouped).map(([user, count]) => ({ user, count }))

  return (
    <>
      <div className="panel">
        <div className="header-row">
          <h3>{t("userActivity")}</h3>
          <div className="header-row">
            <input placeholder={t("username")} value={username} onChange={(e) => setUsername(e.target.value)} />
            <button className="secondary-btn" onClick={load}>{t("load")}</button>
          </div>
        </div>
        {error && <div className="error-text">{error}</div>}
      </div>

      <div className="grid-two">
        <div className="panel">
          <h3>{t("activitySummary")}</h3>
          <DataTable
            columns={[
              { key: "user", label: t("username") },
              { key: "count", label: t("actionsCount") },
            ]}
            rows={summaryRows}
          />
        </div>

        <div className="panel">
          <h3>{t("recentActivity")}</h3>
          <DataTable
            columns={[
              { key: "created_at", label: t("date") },
              { key: "username", label: t("username") },
              { key: "action", label: t("action") },
              { key: "entity_type", label: t("entityType") },
              { key: "entity_id", label: t("entityId") },
            ]}
            rows={rows.slice(0, 50)}
          />
        </div>
      </div>
    </>
  );
}
