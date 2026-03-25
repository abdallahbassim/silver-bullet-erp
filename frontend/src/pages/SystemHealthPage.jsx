import React, { useEffect, useState } from "react";
import { apiFetch } from "../api";

function formatSize(bytes) {
  if (!bytes && bytes !== 0) return "-";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function SystemHealthPage() {
  const [status, setStatus] = useState(null);
  const [backups, setBackups] = useState([]);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  function load() {
    Promise.all([
      apiFetch("/system-health/status"),
      apiFetch("/system-health/backups"),
    ]).then(([s, b]) => {
      setStatus(s);
      setBackups(b || []);
    }).catch(e => setErr(e.message));
  }

  useEffect(() => { load(); }, []);

  async function createBackup() {
    try {
      setErr(""); setMsg("");
      const res = await apiFetch("/system-health/backup", { method: "POST" });
      setMsg(`${res.message}: ${res.file}`);
      load();
    } catch (e) {
      setErr(e.message);
    }
  }

  async function restoreBackup(filename) {
    try {
      setErr(""); setMsg("");
      const res = await apiFetch(`/system-health/restore?filename=${encodeURIComponent(filename)}`, { method: "POST" });
      setMsg(res.message);
    } catch (e) {
      setErr(e.message);
    }
  }

  async function cleanupBackups() {
    try {
      setErr(""); setMsg("");
      const res = await apiFetch("/system-health/cleanup?keep_latest=5", { method: "POST" });
      setMsg(`${res.message}. Removed: ${(res.removed_files || []).length}`);
      load();
    } catch (e) {
      setErr(e.message);
    }
  }

  if (!status) return <div className="panel">Loading...</div>;

  return (
    <>
      <div className="kpi-grid">
        <div className="kpi-card"><div>Database</div><strong>{status.database}</strong></div>
        <div className="kpi-card"><div>Backups</div><strong>{status.backup_files_count || 0}</strong></div>
        <div className="kpi-card"><div>pg_dump</div><strong>{status.pg_dump_available ? "OK" : "Missing"}</strong></div>
        <div className="kpi-card"><div>psql</div><strong>{status.psql_available ? "OK" : "Missing"}</strong></div>
      </div>

      <div className="panel">
        <h3>System Health</h3>
        <div className="mobile-muted">Server time: {status.server_time}</div>
        {status.database_error ? <div className="error-text" style={{ marginTop: 8 }}>{status.database_error}</div> : null}
      </div>

      <div className="panel">
        <div className="header-row">
          <h3>Backup & Restore</h3>
          <div style={{ display: "flex", gap: 8 }}>
            <button className="secondary-btn" onClick={cleanupBackups}>Cleanup Old Backups</button>
            <button className="primary-btn" onClick={createBackup}>Create Backup</button>
          </div>
        </div>
      </div>

      <div className="panel">
        <h3>Available Backups</h3>
        <div style={{ display: "grid", gap: 10 }}>
          {backups.map((b, i) => (
            <div key={i} className="search-item">
              <div className="header-row">
                <b>{b.filename}</b>
                <span>{formatSize(b.size_bytes)}</span>
              </div>
              <div className="mobile-muted" style={{ marginTop: 6 }}>
                Modified: {b.modified_at}
              </div>
              <div className="header-row" style={{ marginTop: 10 }}>
                <a className="secondary-btn" href={`/api/system-health/download?filename=${encodeURIComponent(b.filename)}`}>Download</a>
                <button className="primary-btn" onClick={() => restoreBackup(b.filename)}>Restore</button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {err && <div className="error-text">{err}</div>}
      {msg && <div className="success-text">{msg}</div>}
    </>
  );
}
