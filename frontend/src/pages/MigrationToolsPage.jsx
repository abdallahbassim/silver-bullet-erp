import React, { useEffect, useState } from "react";
import { apiFetch } from "../api";

export default function MigrationToolsPage() {
  const [schema, setSchema] = useState(null);
  const [status, setStatus] = useState(null);
  const [err, setErr] = useState("");

  useEffect(() => {
    Promise.all([
      apiFetch("/migration-tools/db-schema-summary"),
      apiFetch("/migration-tools/migration-status"),
    ]).then(([schemaRes, statusRes]) => {
      setSchema(schemaRes);
      setStatus(statusRes);
    }).catch(e => setErr(e.message));
  }, []);

  if (err) return <div className="error-text">{err}</div>;
  if (!schema || !status) return <div className="panel">Loading...</div>;

  return (
    <>
      <div className="kpi-grid">
        <div className="kpi-card"><div>DB Tables</div><strong>{schema.table_count || 0}</strong></div>
        <div className="kpi-card"><div>Migrations</div><strong>{status.migration_files_count || 0}</strong></div>
      </div>

      <div className="panel">
        <h3>Migration Hardening</h3>
        <div className="mobile-muted">
          This page helps stabilize schema management and reduce database drift between environments.
        </div>
      </div>

      <div className="panel">
        <h3>Recommendation</h3>
        <div className="search-item">
          <div className="mobile-muted">{status.recommendation}</div>
        </div>
      </div>

      <div className="panel">
        <h3>Migration Files</h3>
        <div style={{ display: "grid", gap: 10 }}>
          {(status.migration_files || []).map((f, i) => (
            <div key={i} className="search-item">
              <b>{f}</b>
            </div>
          ))}
        </div>
      </div>

      <div className="panel">
        <h3>Database Tables</h3>
        <div style={{ display: "grid", gap: 10 }}>
          {(schema.tables || []).slice(0, 50).map((t, i) => (
            <div key={i} className="search-item">
              <div className="header-row">
                <b>{t.table_name}</b>
                <span>{t.column_count} columns</span>
              </div>
              <div className="mobile-muted" style={{ marginTop: 6 }}>
                {t.columns.join(", ")}
              </div>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
