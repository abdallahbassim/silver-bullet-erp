import React, { useEffect, useState } from "react";
import { apiFetch } from "../api";
import DataTable from "../components/DataTable";

export default function FixedAssetsPage() {
  const [scope, setScope] = useState({ companies: [], branches: [] });
  const [assets, setAssets] = useState([]);
  const [depreciation, setDepreciation] = useState([]);
  const [summary, setSummary] = useState({});
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [selectedAsset, setSelectedAsset] = useState("");
  const [form, setForm] = useState({
    name: "",
    asset_code: "",
    company_id: "",
    branch_id: "",
    purchase_date: "",
    purchase_cost: "",
    salvage_value: "0",
    useful_life_months: "12",
    depreciation_method: "straight_line",
    notes: "",
  });

  function load() {
    Promise.all([
      apiFetch("/scope/options"),
      apiFetch("/fixed-assets/"),
      apiFetch("/fixed-assets/depreciation"),
      apiFetch("/fixed-assets/summary"),
    ]).then(([sc, a, d, s]) => {
      setScope({ companies: sc.companies || [], branches: sc.branches || [] });
      setAssets(a || []);
      setDepreciation(d || []);
      setSummary(s || {});
    }).catch(e => setErr(e.message));
  }

  useEffect(() => { load(); }, []);

  const branches = form.company_id
    ? (scope.branches || []).filter(b => String(b.company_id) === String(form.company_id))
    : (scope.branches || []);

  async function createAsset(e) {
    e.preventDefault();
    try {
      setErr(""); setMsg("");
      const res = await apiFetch("/fixed-assets/", {
        method: "POST",
        body: JSON.stringify({
          name: form.name,
          asset_code: form.asset_code,
          company_id: form.company_id ? Number(form.company_id) : null,
          branch_id: form.branch_id ? Number(form.branch_id) : null,
          purchase_date: form.purchase_date ? new Date(form.purchase_date).toISOString() : null,
          purchase_cost: Number(form.purchase_cost),
          salvage_value: Number(form.salvage_value || 0),
          useful_life_months: Number(form.useful_life_months || 12),
          depreciation_method: form.depreciation_method,
          notes: form.notes || null,
        }),
      });
      setMsg(res.message);
      setForm({
        name: "", asset_code: "", company_id: "", branch_id: "", purchase_date: "",
        purchase_cost: "", salvage_value: "0", useful_life_months: "12", depreciation_method: "straight_line", notes: "",
      });
      load();
    } catch (e) {
      setErr(e.message);
    }
  }

  async function runDepreciation(assetId) {
    try {
      const res = await apiFetch(`/fixed-assets/${assetId}/run-depreciation`, {
        method: "POST",
        body: JSON.stringify({}),
      });
      setMsg(res.message);
      load();
    } catch (e) {
      setErr(e.message);
    }
  }

  async function loadDep(assetId) {
    try {
      setSelectedAsset(assetId);
      const res = await apiFetch(`/fixed-assets/depreciation?asset_id=${assetId}`);
      setDepreciation(res || []);
    } catch (e) {
      setErr(e.message);
    }
  }

  return (
    <>
      <div className="kpi-grid">
        <div className="kpi-card"><div>Assets</div><strong>{summary.assets_count || 0}</strong></div>
        <div className="kpi-card"><div>Active</div><strong>{summary.active_assets || 0}</strong></div>
        <div className="kpi-card"><div>Purchase Cost</div><strong>{summary.purchase_cost_total || 0}</strong></div>
        <div className="kpi-card"><div>Book Value</div><strong>{summary.book_value_total || 0}</strong></div>
      </div>

      <div className="grid-two">
        <div className="panel">
          <h3>Fixed Assets</h3>
          <form className="form-grid" onSubmit={createAsset}>
            <input placeholder="Asset name" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
            <input placeholder="Asset code" value={form.asset_code} onChange={e => setForm({ ...form, asset_code: e.target.value })} />
            <select value={form.company_id} onChange={e => setForm({ ...form, company_id: e.target.value, branch_id: "" })}>
              <option value="">Company</option>
              {scope.companies.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <select value={form.branch_id} onChange={e => setForm({ ...form, branch_id: e.target.value })}>
              <option value="">Branch</option>
              {branches.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
            <input type="date" value={form.purchase_date} onChange={e => setForm({ ...form, purchase_date: e.target.value })} />
            <input placeholder="Purchase cost" value={form.purchase_cost} onChange={e => setForm({ ...form, purchase_cost: e.target.value })} />
            <input placeholder="Salvage value" value={form.salvage_value} onChange={e => setForm({ ...form, salvage_value: e.target.value })} />
            <input placeholder="Useful life months" value={form.useful_life_months} onChange={e => setForm({ ...form, useful_life_months: e.target.value })} />
            <select value={form.depreciation_method} onChange={e => setForm({ ...form, depreciation_method: e.target.value })}>
              <option value="straight_line">Straight Line</option>
            </select>
            <input placeholder="Notes" value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} />
            <button className="primary-btn" type="submit">Create Asset</button>
          </form>
        </div>

        <div className="panel">
          <h3>Depreciation Actions</h3>
          <div style={{ display: "grid", gap: 10 }}>
            {assets.slice(0, 10).map(a => (
              <div key={a.id} className="search-item">
                <div className="header-row">
                  <b>{a.asset_code} - {a.name}</b>
                  <span>{a.status}</span>
                </div>
                <div className="mobile-muted" style={{ marginTop: 6 }}>Monthly: {a.monthly_depreciation}</div>
                <div className="header-row" style={{ marginTop: 10 }}>
                  <button className="secondary-btn" onClick={() => loadDep(a.id)}>View Depreciation</button>
                  <button className="primary-btn" onClick={() => runDepreciation(a.id)}>Run Depreciation</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="panel">
        <h3>Asset List</h3>
        <DataTable
          columns={[
            { key: "asset_code", label: "Code" },
            { key: "name", label: "Name" },
            { key: "purchase_cost", label: "Purchase Cost" },
            { key: "salvage_value", label: "Salvage" },
            { key: "useful_life_months", label: "Life Months" },
            { key: "monthly_depreciation", label: "Monthly Dep." },
            { key: "status", label: "Status" },
          ]}
          rows={assets}
        />
      </div>

      <div className="panel">
        <h3>Depreciation Entries {selectedAsset ? `(Asset ${selectedAsset})` : ""}</h3>
        <DataTable
          columns={[
            { key: "fixed_asset_id", label: "Asset" },
            { key: "period_label", label: "Period" },
            { key: "depreciation_amount", label: "Depreciation" },
            { key: "accumulated_depreciation", label: "Accumulated" },
            { key: "book_value", label: "Book Value" },
          ]}
          rows={depreciation}
        />
      </div>

      {err && <div className="error-text">{err}</div>}
      {msg && <div className="success-text">{msg}</div>}
    </>
  );
}
