import React, { useEffect, useState } from "react";
import { apiFetch } from "../api";
import DataTable from "../components/DataTable";

export default function DeliveryDispatchPage() {
  const [scope, setScope] = useState({ companies: [], branches: [] });
  const [customers, setCustomers] = useState([]);
  const [warehouses, setWarehouses] = useState([]);
  const [products, setProducts] = useState([]);
  const [rows, setRows] = useState([]);
  const [summary, setSummary] = useState({});
  const [items, setItems] = useState([]);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  const [form, setForm] = useState({
    dispatch_code: "",
    customer_id: "",
    company_id: "",
    branch_id: "",
    warehouse_id: "",
    delivery_address: "",
    scheduled_date: "",
    driver_name: "",
    vehicle_reference: "",
    route_notes: "",
    notes: "",
    product_id: "",
    quantity: "",
    unit_price: "",
    item_notes: "",
  });

  function load() {
    Promise.all([
      apiFetch("/scope/options"),
      apiFetch("/customers"),
      apiFetch("/warehouses"),
      apiFetch("/products"),
      apiFetch("/delivery-dispatch/"),
      apiFetch("/delivery-dispatch/summary"),
    ]).then(([sc, c, w, p, r, sm]) => {
      setScope({ companies: sc.companies || [], branches: sc.branches || [] });
      setCustomers(c || []);
      setWarehouses(w || []);
      setProducts(p || []);
      setRows(r || []);
      setSummary(sm || {});
    }).catch(e => setErr(e.message));
  }

  useEffect(() => { load(); }, []);

  const branches = form.company_id
    ? (scope.branches || []).filter(b => String(b.company_id) === String(form.company_id))
    : (scope.branches || []);

  function addItem() {
    if (!form.product_id) return;
    setItems([
      ...items,
      {
        product_id: Number(form.product_id),
        quantity: Number(form.quantity || 0),
        unit_price: Number(form.unit_price || 0),
        line_total: Number(form.quantity || 0) * Number(form.unit_price || 0),
        notes: form.item_notes || null,
      }
    ]);
    setForm({
      ...form,
      product_id: "",
      quantity: "",
      unit_price: "",
      item_notes: "",
    });
  }

  async function createDispatch(e) {
    e.preventDefault();
    try {
      setErr(""); setMsg("");
      const res = await apiFetch("/delivery-dispatch/", {
        method: "POST",
        body: JSON.stringify({
          dispatch_code: form.dispatch_code,
          customer_id: form.customer_id ? Number(form.customer_id) : null,
          company_id: form.company_id ? Number(form.company_id) : null,
          branch_id: form.branch_id ? Number(form.branch_id) : null,
          warehouse_id: form.warehouse_id ? Number(form.warehouse_id) : null,
          delivery_address: form.delivery_address || null,
          scheduled_date: form.scheduled_date ? new Date(form.scheduled_date).toISOString() : null,
          driver_name: form.driver_name || null,
          vehicle_reference: form.vehicle_reference || null,
          route_notes: form.route_notes || null,
          notes: form.notes || null,
          items: items.map(x => ({
            product_id: x.product_id,
            quantity: x.quantity,
            unit_price: x.unit_price,
            notes: x.notes,
          })),
        }),
      });
      setMsg(res.message);
      setItems([]);
      setForm({
        dispatch_code: "", customer_id: "", company_id: "", branch_id: "", warehouse_id: "",
        delivery_address: "", scheduled_date: "", driver_name: "", vehicle_reference: "",
        route_notes: "", notes: "", product_id: "", quantity: "", unit_price: "", item_notes: "",
      });
      load();
    } catch (e) {
      setErr(e.message);
    }
  }

  async function setStatus(id, status) {
    try {
      const payload = { status }
      if (status === "delivered") payload.proof_of_delivery = "POD recorded"
      const res = await apiFetch(`/delivery-dispatch/${id}/update`, {
        method: "POST",
        body: JSON.stringify(payload),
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
        <div className="kpi-card"><div>Dispatches</div><strong>{summary.dispatches_count || 0}</strong></div>
        <div className="kpi-card"><div>In Transit</div><strong>{summary.in_transit_count || 0}</strong></div>
        <div className="kpi-card"><div>Delivered</div><strong>{summary.delivered_count || 0}</strong></div>
        <div className="kpi-card"><div>Total Amount</div><strong>{summary.total_amount || 0}</strong></div>
      </div>

      <div className="grid-two">
        <div className="panel">
          <h3>Delivery Dispatch</h3>
          <form className="form-grid" onSubmit={createDispatch}>
            <input placeholder="Dispatch code" value={form.dispatch_code} onChange={e => setForm({ ...form, dispatch_code: e.target.value })} />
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
            <select value={form.warehouse_id} onChange={e => setForm({ ...form, warehouse_id: e.target.value })}>
              <option value="">Warehouse</option>
              {warehouses.map(x => <option key={x.id} value={x.id}>{x.name}</option>)}
            </select>
            <input placeholder="Delivery address" value={form.delivery_address} onChange={e => setForm({ ...form, delivery_address: e.target.value })} />
            <input type="date" value={form.scheduled_date} onChange={e => setForm({ ...form, scheduled_date: e.target.value })} />
            <input placeholder="Driver name" value={form.driver_name} onChange={e => setForm({ ...form, driver_name: e.target.value })} />
            <input placeholder="Vehicle reference" value={form.vehicle_reference} onChange={e => setForm({ ...form, vehicle_reference: e.target.value })} />
            <input placeholder="Route notes" value={form.route_notes} onChange={e => setForm({ ...form, route_notes: e.target.value })} />
            <input placeholder="Notes" value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} />

            <select value={form.product_id} onChange={e => setForm({ ...form, product_id: e.target.value })}>
              <option value="">Product</option>
              {products.map(x => <option key={x.id} value={x.id}>{x.part_number || x.name}</option>)}
            </select>
            <input placeholder="Quantity" value={form.quantity} onChange={e => setForm({ ...form, quantity: e.target.value })} />
            <input placeholder="Unit price" value={form.unit_price} onChange={e => setForm({ ...form, unit_price: e.target.value })} />
            <input placeholder="Item notes" value={form.item_notes} onChange={e => setForm({ ...form, item_notes: e.target.value })} />
            <button className="secondary-btn" type="button" onClick={addItem}>Add Item</button>
            <button className="primary-btn" type="submit">Create Dispatch</button>
          </form>
        </div>

        <div className="panel">
          <h3>Dispatch Items</h3>
          <DataTable
            columns={[
              { key: "product_id", label: "Product" },
              { key: "quantity", label: "Qty" },
              { key: "unit_price", label: "Price" },
              { key: "line_total", label: "Total" },
              { key: "notes", label: "Notes" },
            ]}
            rows={items}
          />
        </div>
      </div>

      <div className="panel">
        <h3>Dispatch Actions</h3>
        <div style={{ display: "grid", gap: 10, marginBottom: 12 }}>
          {rows.slice(0, 10).map(r => (
            <div key={r.id} className="search-item">
              <div className="header-row">
                <b>{r.dispatch_code}</b>
                <span>{r.status}</span>
              </div>
              <div className="mobile-muted" style={{ marginTop: 6 }}>
                Driver: {r.driver_name || "-"} | Vehicle: {r.vehicle_reference || "-"} | POD: {r.proof_of_delivery || "-"}
              </div>
              <div className="header-row" style={{ marginTop: 10 }}>
                <button className="secondary-btn" onClick={() => setStatus(r.id, "assigned")}>Assign</button>
                <button className="secondary-btn" onClick={() => setStatus(r.id, "in_transit")}>In Transit</button>
                <button className="secondary-btn" onClick={() => setStatus(r.id, "delivered")}>Delivered</button>
                <button className="secondary-btn" onClick={() => setStatus(r.id, "failed")}>Failed</button>
                <button className="primary-btn" onClick={() => setStatus(r.id, "cancelled")}>Cancel</button>
              </div>
            </div>
          ))}
        </div>

        <DataTable
          columns={[
            { key: "dispatch_code", label: "Code" },
            { key: "scheduled_date", label: "Scheduled" },
            { key: "driver_name", label: "Driver" },
            { key: "vehicle_reference", label: "Vehicle" },
            { key: "status", label: "Status" },
            { key: "proof_of_delivery", label: "POD" },
            { key: "total_amount", label: "Amount" },
          ]}
          rows={rows}
        />
      </div>

      {err && <div className="error-text">{err}</div>}
      {msg && <div className="success-text">{msg}</div>}
    </>
  );
}
