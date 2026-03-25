import React, { useEffect, useState } from "react";
import { apiFetch } from "../api";
import DataTable from "../components/DataTable";

export default function EquipmentTrackingPage() {
  const [scope, setScope] = useState({ companies: [], branches: [] });
  const [customers, setCustomers] = useState([]);
  const [products, setProducts] = useState([]);
  const [rows, setRows] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [summary, setSummary] = useState({});
  const [parts, setParts] = useState([]);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  const [form, setForm] = useState({
    serial_number: "",
    machine_model: "",
    customer_id: "",
    company_id: "",
    branch_id: "",
    ownership_status: "active",
    warranty_start: "",
    warranty_end: "",
    delivery_date: "",
    notes: "",
    part_product_id: "",
    part_installed_date: "",
    part_quantity: "",
    part_source_type: "",
    part_source_id: "",
    part_notes: "",
  });

  function load() {
    Promise.all([
      apiFetch("/scope/options"),
      apiFetch("/customers"),
      apiFetch("/products"),
      apiFetch("/equipment-tracking/"),
      apiFetch("/equipment-tracking/warranty-alerts"),
      apiFetch("/equipment-tracking/summary"),
    ]).then(([sc, c, p, r, a, s]) => {
      setScope({ companies: sc.companies || [], branches: sc.branches || [] });
      setCustomers(c || []);
      setProducts(p || []);
      setRows(r || []);
      setAlerts(a || []);
      setSummary(s || {});
    }).catch(e => setErr(e.message));
  }

  useEffect(() => { load(); }, []);

  const branches = form.company_id
    ? (scope.branches || []).filter(b => String(b.company_id) === String(form.company_id))
    : (scope.branches || []);

  function addPart() {
    if (!form.part_product_id) return;
    setParts([
      ...parts,
      {
        product_id: Number(form.part_product_id),
        installed_date: form.part_installed_date ? new Date(form.part_installed_date).toISOString() : null,
        quantity: Number(form.part_quantity || 0),
        source_type: form.part_source_type || null,
        source_id: form.part_source_id ? Number(form.part_source_id) : null,
        notes: form.part_notes || null,
      }
    ]);
    setForm({
      ...form,
      part_product_id: "",
      part_installed_date: "",
      part_quantity: "",
      part_source_type: "",
      part_source_id: "",
      part_notes: "",
    });
  }

  async function createEquipment(e) {
    e.preventDefault();
    try {
      setErr(""); setMsg("");
      const res = await apiFetch("/equipment-tracking/", {
        method: "POST",
        body: JSON.stringify({
          serial_number: form.serial_number,
          machine_model: form.machine_model || null,
          customer_id: form.customer_id ? Number(form.customer_id) : null,
          company_id: form.company_id ? Number(form.company_id) : null,
          branch_id: form.branch_id ? Number(form.branch_id) : null,
          ownership_status: form.ownership_status,
          warranty_start: form.warranty_start ? new Date(form.warranty_start).toISOString() : null,
          warranty_end: form.warranty_end ? new Date(form.warranty_end).toISOString() : null,
          delivery_date: form.delivery_date ? new Date(form.delivery_date).toISOString() : null,
          notes: form.notes || null,
          installed_parts: parts,
        }),
      });
      setMsg(res.message);
      setParts([]);
      setForm({
        serial_number: "", machine_model: "", customer_id: "", company_id: "", branch_id: "",
        ownership_status: "active", warranty_start: "", warranty_end: "", delivery_date: "", notes: "",
        part_product_id: "", part_installed_date: "", part_quantity: "", part_source_type: "",
        part_source_id: "", part_notes: "",
      });
      load();
    } catch (e) {
      setErr(e.message);
    }
  }

  async function setStatus(id, ownership_status) {
    try {
      const res = await apiFetch(`/equipment-tracking/${id}/update`, {
        method: "POST",
        body: JSON.stringify({ ownership_status }),
      });
      setMsg(res.message);
      load();
    } catch (e) {
      setErr(e.message);
    }
  }

  return (
    <>
      <div className="kpi-grid">
        <div className="kpi-card"><div>Equipment</div><strong>{summary.equipment_count || 0}</strong></div>
        <div className="kpi-card"><div>Warranty Active</div><strong>{summary.warranty_active_count || 0}</strong></div>
        <div className="kpi-card"><div>Installed Parts</div><strong>{summary.installed_parts_count || 0}</strong></div>
        <div className="kpi-card"><div>In Service</div><strong>{summary.in_service_count || 0}</strong></div>
      </div>

      <div className="grid-two">
        <div className="panel">
          <h3>Equipment & Serials</h3>
          <form className="form-grid" onSubmit={createEquipment}>
            <input placeholder="Serial number" value={form.serial_number} onChange={e => setForm({ ...form, serial_number: e.target.value })} />
            <input placeholder="Machine model" value={form.machine_model} onChange={e => setForm({ ...form, machine_model: e.target.value })} />
            <select value={form.customer_id} onChange={e => setForm({ ...form, customer_id: e.target.value })}>
              <option value="">Customer</option>
              {customers.map(x => <option key={x.id} value={x.id}>{x.name}</option>)}
            </select>
            <select value={form.company_id} onChange={e => setForm({ ...form, company_id: e.target.value, branch_id: "" })}>
              <option value="">Company</option>
              {scope.companies.map(x => <option key={x.id} value={x.id}>{x.name}</option>)}
            </select>
            <select value={form.branch_id} onChange={e => setForm({ ...form, branch_id: e.target.value })}>
              <option value="">Branch</option>
              {branches.map(x => <option key={x.id} value={x.id}>{x.name}</option>)}
            </select>
            <select value={form.ownership_status} onChange={e => setForm({ ...form, ownership_status: e.target.value })}>
              <option value="active">Active</option>
              <option value="sold">Sold</option>
              <option value="in_service">In Service</option>
              <option value="retired">Retired</option>
            </select>
            <input type="date" value={form.warranty_start} onChange={e => setForm({ ...form, warranty_start: e.target.value })} />
            <input type="date" value={form.warranty_end} onChange={e => setForm({ ...form, warranty_end: e.target.value })} />
            <input type="date" value={form.delivery_date} onChange={e => setForm({ ...form, delivery_date: e.target.value })} />
            <input placeholder="Notes" value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} />

            <select value={form.part_product_id} onChange={e => setForm({ ...form, part_product_id: e.target.value })}>
              <option value="">Installed part product</option>
              {products.map(x => <option key={x.id} value={x.id}>{x.part_number || x.name}</option>)}
            </select>
            <input type="date" value={form.part_installed_date} onChange={e => setForm({ ...form, part_installed_date: e.target.value })} />
            <input placeholder="Part quantity" value={form.part_quantity} onChange={e => setForm({ ...form, part_quantity: e.target.value })} />
            <input placeholder="Source type" value={form.part_source_type} onChange={e => setForm({ ...form, part_source_type: e.target.value })} />
            <input placeholder="Source ID" value={form.part_source_id} onChange={e => setForm({ ...form, part_source_id: e.target.value })} />
            <input placeholder="Part notes" value={form.part_notes} onChange={e => setForm({ ...form, part_notes: e.target.value })} />
            <button className="secondary-btn" type="button" onClick={addPart}>Add Installed Part</button>

            <button className="primary-btn" type="submit">Create Equipment</button>
          </form>
        </div>

        <div className="panel">
          <h3>Installed Parts</h3>
          <DataTable
            columns={[
              { key: "product_id", label: "Product" },
              { key: "installed_date", label: "Installed" },
              { key: "quantity", label: "Qty" },
              { key: "source_type", label: "Source Type" },
              { key: "source_id", label: "Source ID" },
            ]}
            rows={parts}
          />
        </div>
      </div>

      <div className="panel">
        <h3>Warranty Alerts</h3>
        <DataTable
          columns={[
            { key: "serial_number", label: "Serial" },
            { key: "machine_model", label: "Machine" },
            { key: "customer_id", label: "Customer" },
            { key: "warranty_end", label: "Warranty End" },
          ]}
          rows={alerts}
        />
      </div>

      <div className="panel">
        <h3>Equipment Actions</h3>
        <div style={{ display: "grid", gap: 10, marginBottom: 12 }}>
          {rows.slice(0, 10).map(r => (
            <div key={r.id} className="search-item">
              <div className="header-row">
                <b>{r.serial_number}</b>
                <span>{r.ownership_status}</span>
              </div>
              <div className="mobile-muted" style={{ marginTop: 6 }}>
                {r.machine_model || "-"} | Parts: {(r.installed_parts || []).length}
              </div>
              <div className="header-row" style={{ marginTop: 10 }}>
                <button className="secondary-btn" onClick={() => setStatus(r.id, "active")}>Active</button>
                <button className="secondary-btn" onClick={() => setStatus(r.id, "in_service")}>In Service</button>
                <button className="secondary-btn" onClick={() => setStatus(r.id, "sold")}>Sold</button>
                <button className="primary-btn" onClick={() => setStatus(r.id, "retired")}>Retired</button>
              </div>
            </div>
          ))}
        </div>

        <DataTable
          columns={[
            { key: "serial_number", label: "Serial" },
            { key: "machine_model", label: "Machine" },
            { key: "customer_id", label: "Customer" },
            { key: "ownership_status", label: "Status" },
            { key: "warranty_end", label: "Warranty End" },
          ]}
          rows={rows}
        />
      </div>

      {err && <div className="error-text">{err}</div>}
      {msg && <div className="success-text">{msg}</div>}
    </>
  );
}
