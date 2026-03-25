import React, { useState } from "react";
import { apiFetch } from "../api";
import DataTable from "../components/DataTable";
import { useTranslation } from "react-i18next";

export default function AuditPage() {
  const { t } = useTranslation();
  const [rows, setRows] = useState([]);
  const [filters, setFilters] = useState({ username: "", entity_type: "" });
  const [error, setError] = useState("");

  async function load() {
    try {
      setError("");
      const qs = new URLSearchParams();
      if (filters.username) qs.set("username", filters.username);
      if (filters.entity_type) qs.set("entity_type", filters.entity_type);
      const data = await apiFetch(`/audit/logs${qs.toString() ? "?" + qs.toString() : ""}`);
      setRows(data);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <>
      <div className="panel">
        <div className="form-grid">
          <input placeholder={t("username")} value={filters.username} onChange={(e) => setFilters({ ...filters, username: e.target.value })} />
          <input placeholder={t("entityType")} value={filters.entity_type} onChange={(e) => setFilters({ ...filters, entity_type: e.target.value })} />
          <button className="secondary-btn" onClick={load}>{t("load")}</button>
        </div>
        {error && <div className="error-text">{error}</div>}
      </div>
      <div className="panel">
        <DataTable
          columns={[
            { key: "created_at", label: t("date") },
            { key: "username", label: t("username") },
            { key: "action", label: t("action") },
            { key: "entity_type", label: t("entityType") },
            { key: "entity_id", label: t("entityId") },
            { key: "details", label: t("details") },
          ]}
          rows={rows}
        />
      </div>
    </>
  );
}
