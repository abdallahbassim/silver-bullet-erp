import React, { useEffect, useState } from "react";
import { apiFetch } from "../api";
import DataTable from "../components/DataTable";

export default function ServiceOrdersPage() {
  const [scope, setScope] = useState({ companies: [], branches: [] });
  const [customers, setCustomers] = useState([]);
  const [products, setProducts] = useState([]);
  const [rows, setRows] = useState([]);
  const [summary, setSummary] = useState({});
  const [parts, setParts] = useState([]);
  const [labor, setLabor] = useState([]);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  const [form, setForm] = useState({
    service_code: "",
    customer_id: "",
    company_id: "",
    branch_id: "",
    machine_model: "",
    serial_number: "",
    complaint: "",
    diagnosis: "",
    assigned_technician: "",
    estimated_cost: "",
    warranty_status: "unknown",
    notes: "",
    part_product_id: "",
    part_quantity: "",
    part_unit_cost: "",
    part_notes: "",
    labor_title: "",
    labor_hours: "",
    labor_hourly_rate: "",
    labor_technician_name: "",
    labor_notes: "",
  });

  function load() {
    Promise.all([
      apiFetch("/scope/options"),
      apiFetch("/customers"),
      apiFetch("/products"),
      apiFetch("/service-orders/"),
      apiFetch("/service-orders/summary"),
    ]).then(([sc, c, p, r, sm]) => {
      setScope({ companies: sc.companies || [], branches: sc.branches || [] });
      setCustomers(c || []);
      setProducts(p || []);
      setRows(r || []);
      setSummary(sm || {});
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
        quantity: Number(form.part_quantity || 0),
        unit_cost: Number(form.part_unit_cost || 0),
        notes: form.part_notes || null,
      }
    ]);
    setForm({
      ...form,
      part_product_id: "",
      part_quantity: "",
      part_unit_cost: "",
      part_notes: "",
    });
  }

  function addLabor() {
    if (!form.labor_title) return;
    setLabor([
      ...labor,
      {
        labor_title: form.labor_title,
        hours: Number(form.labor_hours || 0),
        hourly_rate: Number(form.labor_hourly_rate || 0),
        technician_name: form.labor_technician_name || null,
        notes: form.labor_notes || null,
      }
    ]);
    setForm({
      ...form,
      labor_title: "",
      labor_hours: "",
      labor_hourly_rate: "",
      labor_technician_name: "",
      labor_notes: "",
    });
  }

  async function createServiceOrder(e) {
    e.preventDefault();
    try {
      setErr(""); setMsg("");
      const res = await apiFetch("/service-orders/", {
        method: "POST",
        body: JSON.stringify({
          service_code: form.service_code,
          customer_id: form.customer_id ? Number(form.customer_id) : null,
          company_id: form.company_id ? Number(form.company_id) : null,
          branch_id: form.branch_id ? Number(form.branch_id) : null,
          machine_model: form.machine_model || null,
          serial_number: form.serial_number || null,
          complaint: form.complaint || null,
          diagnosis: form.diagnosis || null,
          assigned_technician: form.assigned_technician || null,
          estimated_cost: Number(form.estimated_cost || 0),
          warranty_status: form.warranty_status || null,
          notes: form.notes || null,
          parts,
          labor,
        }),
      });
      setMsg(res.message);
      setParts([]);
      setLabor([]);
      setForm({
        service_code: "", customer_id: "", company_id: "", branch_id: "", machine_model: "",
        serial_number: "", complaint: "", diagnosis: "", assigned_technician: "",
        estimated_cost: "", warranty_status: "unknown", notes: "",
        part_product_id: "", part_quantity: "", part_unit_cost: "", part_notes: "",
        labor_title: "", labor_hours: "", labor_hourly_rate: "", labor_technician_name: "", labor_notes: "",
      });
      load();
    } catch (e) {
      setErr(e.message);
    }
  }

  async function setStatus(id, status) {
    try {
      const res = await apiFetch(`/service-orders/${id}/update`, {
        method: "POST",
        body: JSON.stringify({ status }),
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
        <div className="kpi-card"><div>Service Orders</div><strong>{summary.service_orders_count || 0}</strong></div>
        <div className="kpi-card"><div>In Progress</div><strong>{summary.in_progress_count || 0}</strong></div>
        <div className="kpi-card"><div>Completed</div><strong>{summary.completed_count || 0}</strong></div>
        <div className="kpi-card"><div>Actual Total</div><strong>{summary.actual_total || 0}</strong></div>
      </div>

      <div className="grid-two">
        <div className="panel">
          <h3>Service Orders</h3>
          <form className="form-grid" onSubmit={createServiceOrder}>
            <input placeholder="Service code" value={form.service_code} onChange={e => setForm({ ...form, service_code: e.target.value })} />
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
            <input placeholder="Machine model" value={form.machine_model} onChange={e => setForm({ ...form, machine_model: e.target.value })} />
            <input placeholder="Serial number" value={form.serial_number} onChange={e => setForm({ ...form, serial_number: e.target.value })} />
            <input placeholder="Complaint" value={form.complaint} onChange={e => setForm({ ...form, complaint: e.target.value })} />
            <input placeholder="Diagnosis" value={form.diagnosis} onChange={e => setForm({ ...form, diagnosis: e.target.value })} />
            <input placeholder="Assigned technician" value={form.assigned_technician} onChange={e => setForm({ ...form, assigned_technician: e.target.value })} />
            <input placeholder="Estimated cost" value={form.estimated_cost} onChange={e => setForm({ ...form, estimated_cost: e.target.value })} />
            <select value={form.warranty_status} onChange={e => setForm({ ...form, warranty_status: e.target.value })}>
              <option value="unknown">Unknown</option>
              <option value="in_warranty">In Warranty</option>
              <option value="out_of_warranty">Out of Warranty</option>
            </select>
            <input placeholder="Notes" value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} />

            <select value={form.part_product_id} onChange={e => setForm({ ...form, part_product_id: e.target.value })}>
              <option value="">Part Product</option>
              {products.map(x => <option key={x.id} value={x.id}>{x.part_number || x.name}</option>)}
            </select>
            <input placeholder="Part quantity" value={form.part_quantity} onChange={e => setForm({ ...form, part_quantity: e.target.value })} />
            <input placeholder="Part unit cost" value={form.part_unit_cost} onChange={e => setForm({ ...form, part_unit_cost: e.target.value })} />
            <input placeholder="Part notes" value={form.part_notes} onChange={e => setForm({ ...form, part_notes: e.target.value })} />
            <button className="secondary-btn" type="button" onClick={addPart}>Add Part</button>

            <input placeholder="Labor title" value={form.labor_title} onChange={e => setForm({ ...form, labor_title: e.target.value })} />
            <input placeholder="Labor hours" value={form.labor_hours} onChange={e => setForm({ ...form, labor_hours: e.target.value })} />
            <input placeholder="Hourly rate" value={form.labor_hourly_rate} onChange={e => setForm({ ...form, labor_hourly_rate: e.target.value })} />
            <input placeholder="Labor technician" value={form.labor_technician_name} onChange={e => setForm({ ...form, labor_technician_name: e.target.value })} />
            <input placeholder="Labor notes" value={form.labor_notes} onChange={e => setForm({ ...form, labor_notes: e.target.value })} />
            <button className="secondary-btn" type="button" onClick={addLabor}>Add Labor</button>

            <button className="primary-btn" type="submit">Create Service Order</button>
          </form>
        </div>

        <div className="panel">
          <h3>Parts & Labor</h3>
          <h4 style={{ marginBottom: 8 }}>Parts</h4>
          <DataTable
            columns={[
              { key: "product_id", label: "Product" },
              { key: "quantity", label: "Qty" },
              { key: "unit_cost", label: "Unit Cost" },
              { key: "notes", label: "Notes" },
            ]}
            rows={parts}
          />
          <h4 style={{ margin: "14px 0 8px" }}>Labor</h4>
          <DataTable
            columns={[
              { key: "labor_title", label: "Labor" },
              { key: "hours", label: "Hours" },
              { key: "hourly_rate", label: "Rate" },
              { key: "technician_name", label: "Technician" },
            ]}
            rows={labor}
          />
        </div>
      </div>

      <div className="panel">
        <h3>Workshop Actions</h3>
        <div style={{ display: "grid", gap: 10, marginBottom: 12 }}>
          {rows.slice(0, 10).map(r => (
            <div key={r.id} className="search-item">
              <div className="header-row">
                <b>{r.service_code}</b>
                <span>{r.status}</span>
              </div>
              <div className="mobile-muted" style={{ marginTop: 6 }}>
                {r.machine_model || "-"} | {r.assigned_technician || "-"} | Actual: {r.actual_cost}
              </div>
              <div className="header-row" style={{ marginTop: 10 }}>
                <button className="secondary-btn" onClick={() => setStatus(r.id, "in_progress")}>In Progress</button>
                <button className="secondary-btn" onClick={() => setStatus(r.id, "waiting_parts")}>Waiting Parts</button>
                <button className="secondary-btn" onClick={() => setStatus(r.id, "completed")}>Completed</button>
                <button className="secondary-btn" onClick={() => setStatus(r.id, "delivered")}>Delivered</button>
                <button className="primary-btn" onClick={() => setStatus(r.id, "cancelled")}>Cancel</button>
              </div>
            </div>
          ))}
        </div>

        <DataTable
          columns={[
            { key: "service_code", label: "Code" },
            { key: "machine_model", label: "Machine" },
            { key: "serial_number", label: "Serial" },
            { key: "assigned_technician", label: "Technician" },
            { key: "status", label: "Status" },
            { key: "estimated_cost", label: "Estimated" },
            { key: "actual_cost", label: "Actual" },
          ]}
          rows={rows}
        />
      </div>

      {err && <div className="error-text">{err}</div>}
      {msg && <div className="success-text">{msg}</div>}
    </>
  );
}
