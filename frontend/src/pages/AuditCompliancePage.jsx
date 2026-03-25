import React, { useEffect, useState } from "react";
import { apiFetch } from "../api";
import DataTable from "../components/DataTable";
import { useTranslation } from "react-i18next";

export default function AuditCompliancePage() {
  const { t } = useTranslation();
  const [summary, setSummary] = useState({ actions: [], entities: [], users: [] });
  const [logs, setLogs] = useState([]);
  const [filters, setFilters] = useState({ username: "", action: "", entity_type: "", entity_id: "" });
  const [error, setError] = useState("");

  function loadSummary() {
    apiFetch("/audit-compliance/summary")
      .then(setSummary)
      .catch((err) => setError(err.message));
  }

  function loadLogs() {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([k, v]) => {
      if (v !== "") params.append(k, v);
    });
    apiFetch(`/audit-compliance/logs${params.toString() ? "?" + params.toString() : ""}`)
      .then(setLogs)
      .catch((err) => setError(err.message));
  }

  useEffect(() => {
    loadSummary();
    loadLogs();
  }, []);

  return (
    <>
      {error && <div className="error-text">{error}</div>}

      <div className="kpi-grid">
        <div className="kpi-card">
          <div>{t("totalAuditLogs")}</div>
          <strong>{summary.total_logs || 0}</strong>
        </div>
      </div>

      <div className="grid-two">
        <div className="panel">
          <h3>{t("auditFilters")}</h3>
          <div className="form-grid">
            <input placeholder={t("username")} value={filters.username} onChange={(e) => setFilters({ ...filters, username: e.target.value })} />
            <input placeholder={t("action")} value={filters.action} onChange={(e) => setFilters({ ...filters, action: e.target.value })} />
            <input placeholder={t("entityType")} value={filters.entity_type} onChange={(e) => setFilters({ ...filters, entity_type: e.target.value })} />
            <input placeholder={t("entityId")} value={filters.entity_id} onChange={(e) => setFilters({ ...filters, entity_id: e.target.value })} />
            <button className="primary-btn" onClick={loadLogs}>{t("applyFilters")}</button>
          </div>
        </div>

        <div className="panel">
          <h3>{t("auditSummary")}</h3>
          <div className="table-placeholder">
            <div><b>{t("topActions")}:</b> {(summary.actions || []).slice(0, 5).map(x => `${x.name} (${x.count})`).join(", ") || "-"}</div>
            <div style={{ marginTop: 8 }}><b>{t("topEntities")}:</b> {(summary.entities || []).slice(0, 5).map(x => `${x.name} (${x.count})`).join(", ") || "-"}</div>
            <div style={{ marginTop: 8 }}><b>{t("topUsers")}:</b> {(summary.users || []).slice(0, 5).map(x => `${x.name} (${x.count})`).join(", ") || "-"}</div>
          </div>
        </div>
      </div>

      <div className="panel">
        <h3>{t("auditLogs")}</h3>
        <DataTable
          columns={[
            { key: "id", label: "ID" },
            { key: "username", label: t("username") },
            { key: "action", label: t("action") },
            { key: "entity_type", label: t("entityType") },
            { key: "entity_id", label: t("entityId") },
            { key: "details", label: t("details") },
            { key: "created_at", label: t("createdAt") },
          ]}
          rows={logs}
        />
      </div>
    </>
  );
}
