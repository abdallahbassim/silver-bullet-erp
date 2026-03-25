import React, { useEffect, useState } from "react";
import { apiFetch } from "../api";
import DataTable from "../components/DataTable";

export default function InventoryValuationPage() {
  const [snapshots, setSnapshots] = useState([]);
  const [items, setItems] = useState([]);
  const [summary, setSummary] = useState({});
  const [selectedSnapshot, setSelectedSnapshot] = useState("");
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [form, setForm] = useState({
    snapshot_code: "",
    valuation_method: "moving_average",
    notes: "",
  });

  function load() {
    Promise.all([
      apiFetch("/inventory-valuation/snapshots"),
      apiFetch("/inventory-valuation/summary"),
    ]).then(([s, sm]) => {
      setSnapshots(s || []);
      setSummary(sm || {});
    }).catch(e => setErr(e.message));
  }

  useEffect(() => { load(); }, []);

  async function createSnapshot(e) {
    e.preventDefault();
    try {
      setErr(""); setMsg("");
      const res = await apiFetch("/inventory-valuation/snapshot", {
        method: "POST",
        body: JSON.stringify({
          snapshot_code: form.snapshot_code,
          valuation_method: form.valuation_method,
          notes: form.notes || null,
        }),
      });
      setMsg(res.message);
      setForm({ snapshot_code: "", valuation_method: "moving_average", notes: "" });
      load();
    } catch (e) {
      setErr(e.message);
    }
  }

  async function loadItems() {
    try {
      const url = selectedSnapshot
        ? `/inventory-valuation/snapshot-items?snapshot_id=${selectedSnapshot}`
        : "/inventory-valuation/snapshot-items";
      const res = await apiFetch(url);
      setItems(res || []);
    } catch (e) {
      setErr(e.message);
    }
  }

  return (
    <>
      <div className="kpi-grid">
        <div className="kpi-card"><div>Snapshots</div><strong>{summary.snapshots_count || 0}</strong></div>
        <div className="kpi-card"><div>Items</div><strong>{summary.items_count || 0}</strong></div>
        <div className="kpi-card"><div>Total Value</div><strong>{summary.inventory_value_total || 0}</strong></div>
        <div className="kpi-card"><div>Dead Stock 181+</div><strong>{summary.bucket_181_plus || 0}</strong></div>
      </div>

      <div className="grid-two">
        <div className="panel">
          <h3>Inventory Valuation Snapshot</h3>
          <form className="form-grid" onSubmit={createSnapshot}>
            <input placeholder="Snapshot code" value={form.snapshot_code} onChange={e => setForm({ ...form, snapshot_code: e.target.value })} />
            <select value={form.valuation_method} onChange={e => setForm({ ...form, valuation_method: e.target.value })}>
              <option value="moving_average">Moving Average</option>
              <option value="fifo_ready">FIFO Ready</option>
            </select>
            <input placeholder="Notes" value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} />
            <button className="primary-btn" type="submit">Create Snapshot</button>
          </form>
        </div>

        <div className="panel">
          <h3>Snapshot Browser</h3>
          <div className="header-row">
            <select value={selectedSnapshot} onChange={e => setSelectedSnapshot(e.target.value)}>
              <option value="">All snapshots</option>
              {snapshots.map(s => <option key={s.id} value={s.id}>{s.snapshot_code}</option>)}
            </select>
            <button className="secondary-btn" onClick={loadItems}>Load Items</button>
          </div>
          <div style={{ marginTop: 12 }}>
            <DataTable
              columns={[
                { key: "snapshot_code", label: "Code" },
                { key: "valuation_method", label: "Method" },
                { key: "items_count", label: "Items" },
                { key: "total_value", label: "Value" },
                { key: "created_at", label: "Created" },
              ]}
              rows={snapshots}
            />
          </div>
        </div>
      </div>

      <div className="panel">
        <h3>Valuation Items</h3>
        <DataTable
          columns={[
            { key: "product_id", label: "Product" },
            { key: "quantity", label: "Qty" },
            { key: "unit_cost", label: "Unit Cost" },
            { key: "total_value", label: "Total Value" },
            { key: "age_bucket", label: "Age Bucket" },
          ]}
          rows={items}
        />
      </div>

      {err && <div className="error-text">{err}</div>}
      {msg && <div className="success-text">{msg}</div>}
    </>
  );
}
