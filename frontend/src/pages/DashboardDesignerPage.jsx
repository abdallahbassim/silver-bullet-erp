import React, { useEffect, useState } from "react";
import { apiFetch } from "../api";
import DataTable from "../components/DataTable";

export default function DashboardDesignerPage() {
  const [available, setAvailable] = useState([]);
  const [layouts, setLayouts] = useState([]);
  const [widgets, setWidgets] = useState([]);
  const [selectedLayout, setSelectedLayout] = useState(null);
  const [name, setName] = useState("");
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  function load() {
    Promise.all([
      apiFetch("/dashboard-designer/available-widgets"),
      apiFetch("/dashboard-designer/layouts"),
      apiFetch("/dashboard-designer/default"),
    ]).then(([a, l, d]) => {
      setAvailable(a.widgets || []);
      setLayouts(l || []);
      if (d.layout) {
        setSelectedLayout(d.layout.id);
        setName(d.layout.name || "");
        setWidgets(d.layout.widgets_json || []);
      }
    }).catch(e => setErr(e.message));
  }

  useEffect(() => { load(); }, []);

  function toggleWidget(w) {
    const exists = widgets.find(x => x.key === w.key);
    if (exists) {
      setWidgets(widgets.filter(x => x.key !== w.key));
    } else {
      setWidgets([...widgets, { key: w.key, title: w.title, size: "small" }]);
    }
  }

  function updateSize(key, size) {
    setWidgets(widgets.map(w => w.key === key ? { ...w, size } : w));
  }

  async function saveNew() {
    try {
      setErr(""); setMsg("");
      const res = await apiFetch("/dashboard-designer/layouts", {
        method: "POST",
        body: JSON.stringify({
          name: name || "Custom Dashboard",
          widgets_json: widgets,
          is_default: true,
        }),
      });
      setMsg(res.message);
      load();
    } catch (e) {
      setErr(e.message);
    }
  }

  async function updateCurrent() {
    if (!selectedLayout) return;
    try {
      setErr(""); setMsg("");
      const res = await apiFetch(`/dashboard-designer/layouts/${selectedLayout}/update`, {
        method: "POST",
        body: JSON.stringify({
          name: name || "Updated Dashboard",
          widgets_json: widgets,
          is_default: true,
        }),
      });
      setMsg(res.message);
      load();
    } catch (e) {
      setErr(e.message);
    }
  }

  function loadLayout(layoutId) {
    const found = layouts.find(l => l.id === Number(layoutId) || l.id === layoutId);
    if (!found) return;
    setSelectedLayout(found.id);
    setName(found.name || "");
    setWidgets(found.widgets_json || []);
  }

  return (
    <>
      <div className="grid-two">
        <div className="panel">
          <h3>Dashboard Designer</h3>
          <div className="form-grid">
            <input placeholder="Layout name" value={name} onChange={e => setName(e.target.value)} />
            <select value={selectedLayout || ""} onChange={e => loadLayout(Number(e.target.value))}>
              <option value="">Select layout</option>
              {layouts.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}
            </select>
            <button className="primary-btn" onClick={saveNew}>Save New Layout</button>
            <button className="secondary-btn" onClick={updateCurrent}>Update Current Layout</button>
          </div>

          <h4 style={{ marginTop: 16 }}>Available Widgets</h4>
          <div className="header-row" style={{ gap: 8, flexWrap: "wrap" }}>
            {available.map(w => (
              <label key={w.key} className="search-item" style={{ padding: "8px 10px" }}>
                <input
                  type="checkbox"
                  checked={!!widgets.find(x => x.key === w.key)}
                  onChange={() => toggleWidget(w)}
                  style={{ marginRight: 6 }}
                />
                {w.title}
              </label>
            ))}
          </div>
        </div>

        <div className="panel">
          <h3>Selected Widgets</h3>
          <div style={{ display: "grid", gap: 10 }}>
            {widgets.map(w => (
              <div key={w.key} className="search-item">
                <div className="header-row">
                  <b>{w.title}</b>
                  <span>{w.key}</span>
                </div>
                <div className="header-row" style={{ marginTop: 10 }}>
                  <button className="secondary-btn" onClick={() => updateSize(w.key, "small")}>Small</button>
                  <button className="secondary-btn" onClick={() => updateSize(w.key, "medium")}>Medium</button>
                  <button className="secondary-btn" onClick={() => updateSize(w.key, "large")}>Large</button>
                </div>
                <div className="mobile-muted" style={{ marginTop: 6 }}>Size: {w.size || "small"}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="panel">
        <h3>Layout List</h3>
        <DataTable
          columns={[
            { key: "id", label: "ID" },
            { key: "name", label: "Name" },
            { key: "is_default", label: "Default" },
            { key: "created_at", label: "Created At" },
          ]}
          rows={layouts}
        />
      </div>

      {err && <div className="error-text">{err}</div>}
      {msg && <div className="success-text">{msg}</div>}
    </>
  );
}
