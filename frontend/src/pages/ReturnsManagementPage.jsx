import React, { useEffect, useState } from "react";
import { apiFetch } from "../api";
import DataTable from "../components/DataTable";

export default function ReturnsManagementPage() {
  const [products, setProducts] = useState([]);
  const [warehouses, setWarehouses] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [rows, setRows] = useState([]);
  const [summary, setSummary] = useState({});
  const [items, setItems] = useState([]);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  const [form, setForm] = useState({
    return_code: "",
    return_type: "customer_return",
    customer_id: "",
    supplier_id: "",
    warehouse_id: "",
    reason: "",
    notes: "",
    product_id: "",
    quantity: "",
    unit_price: "",
    item_reason: "",
  });

  function load() {
    Promise.all([
      apiFetch("/products"),
      apiFetch("/warehouses"),
      apiFetch("/customers"),
      apiFetch("/suppliers"),
      apiFetch("/returns-management/"),
      apiFetch("/returns-management/summary"),
    ]).then(([p, w, c, s, r, sm]) => {
      setProducts(p || []);
      setWarehouses(w || []);
      setCustomers(c || []);
      setSuppliers(s || []);
      setRows(r || []);
      setSummary(sm || {});
    }).catch(e => setErr(e.message));
  }

  useEffect(() => { load(); }, []);

  function addItem() {
    if (!form.product_id || !form.quantity) return;
    const qty = Number(form.quantity || 0);
    const price = Number(form.unit_price || 0);
    setItems([
      ...items,
      {
        product_id: Number(form.product_id),
        quantity: qty,
        unit_price: price,
        line_total: qty * price,
        reason: form.item_reason || null,
      }
    ]);
    setForm({
      ...form,
      product_id: "",
      quantity: "",
      unit_price: "",
      item_reason: "",
    });
  }

  async function createReturn(e) {
    e.preventDefault();
    try {
      setErr(""); setMsg("");
      const res = await apiFetch("/returns-management/", {
        method: "POST",
        body: JSON.stringify({
          return_code: form.return_code,
          return_type: form.return_type,
          customer_id: form.return_type === "customer_return" && form.customer_id ? Number(form.customer_id) : null,
          supplier_id: form.return_type === "supplier_return" && form.supplier_id ? Number(form.supplier_id) : null,
          warehouse_id: form.warehouse_id ? Number(form.warehouse_id) : null,
          reason: form.reason || null,
          notes: form.notes || null,
          items: items.map(x => ({
            product_id: x.product_id,
            quantity: x.quantity,
            unit_price: x.unit_price,
            reason: x.reason,
          })),
        }),
      });
      setMsg(res.message);
      setItems([]);
      setForm({
        return_code: "",
        return_type: "customer_return",
        customer_id: "",
        supplier_id: "",
        warehouse_id: "",
        reason: "",
        notes: "",
        product_id: "",
        quantity: "",
        unit_price: "",
        item_reason: "",
      });
      load();
    } catch (e) {
      setErr(e.message);
    }
  }

  async function setStatus(id, status) {
    try {
      const res = await apiFetch(`/returns-management/${id}/update`, {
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
        <div className="kpi-card"><div>Returns</div><strong>{summary.returns_count || 0}</strong></div>
        <div className="kpi-card"><div>Approved</div><strong>{summary.approved_count || 0}</strong></div>
        <div className="kpi-card"><div>Completed</div><strong>{summary.completed_count || 0}</strong></div>
        <div className="kpi-card"><div>Total Amount</div><strong>{summary.total_amount || 0}</strong></div>
      </div>

      <div className="grid-two">
        <div className="panel">
          <h3>Returns Management</h3>
          <form className="form-grid" onSubmit={createReturn}>
            <input placeholder="Return code" value={form.return_code} onChange={e => setForm({ ...form, return_code: e.target.value })} />
            <select value={form.return_type} onChange={e => setForm({ ...form, return_type: e.target.value })}>
              <option value="customer_return">Customer Return</option>
              <option value="supplier_return">Supplier Return</option>
            </select>
            {form.return_type === "customer_return" ? (
              <select value={form.customer_id} onChange={e => setForm({ ...form, customer_id: e.target.value })}>
                <option value="">Customer</option>
                {customers.map(x => <option key={x.id} value={x.id}>{x.name}</option>)}
              </select>
            ) : (
              <select value={form.supplier_id} onChange={e => setForm({ ...form, supplier_id: e.target.value })}>
                <option value="">Supplier</option>
                {suppliers.map(x => <option key={x.id} value={x.id}>{x.name}</option>)}
              </select>
            )}
            <select value={form.warehouse_id} onChange={e => setForm({ ...form, warehouse_id: e.target.value })}>
              <option value="">Warehouse</option>
              {warehouses.map(x => <option key={x.id} value={x.id}>{x.name}</option>)}
            </select>
            <input placeholder="Reason" value={form.reason} onChange={e => setForm({ ...form, reason: e.target.value })} />
            <input placeholder="Notes" value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} />

            <select value={form.product_id} onChange={e => setForm({ ...form, product_id: e.target.value })}>
              <option value="">Product</option>
              {products.map(x => <option key={x.id} value={x.id}>{x.part_number || x.name}</option>)}
            </select>
            <input placeholder="Quantity" value={form.quantity} onChange={e => setForm({ ...form, quantity: e.target.value })} />
            <input placeholder="Unit price" value={form.unit_price} onChange={e => setForm({ ...form, unit_price: e.target.value })} />
            <input placeholder="Item reason" value={form.item_reason} onChange={e => setForm({ ...form, item_reason: e.target.value })} />
            <button className="secondary-btn" type="button" onClick={addItem}>Add Item</button>
            <button className="primary-btn" type="submit">Create Return</button>
          </form>
        </div>

        <div className="panel">
          <h3>Return Items</h3>
          <DataTable
            columns={[
              { key: "product_id", label: "Product" },
              { key: "quantity", label: "Qty" },
              { key: "unit_price", label: "Price" },
              { key: "line_total", label: "Total" },
              { key: "reason", label: "Reason" },
            ]}
            rows={items}
          />
        </div>
      </div>

      <div className="panel">
        <h3>Return Actions</h3>
        <div style={{ display: "grid", gap: 10, marginBottom: 12 }}>
          {rows.slice(0, 10).map(r => (
            <div key={r.id} className="search-item">
              <div className="header-row">
                <b>{r.return_code}</b>
                <span>{r.status}</span>
              </div>
              <div className="mobile-muted" style={{ marginTop: 6 }}>
                {r.return_type} | Amount: {r.total_amount}
              </div>
              <div className="header-row" style={{ marginTop: 10 }}>
                <button className="secondary-btn" onClick={() => setStatus(r.id, "approved")}>Approve</button>
                <button className="secondary-btn" onClick={() => setStatus(r.id, "rejected")}>Reject</button>
                <button className="primary-btn" onClick={() => setStatus(r.id, "completed")}>Complete</button>
              </div>
            </div>
          ))}
        </div>

        <DataTable
          columns={[
            { key: "return_code", label: "Code" },
            { key: "return_type", label: "Type" },
            { key: "status", label: "Status" },
            { key: "total_amount", label: "Amount" },
            { key: "reason", label: "Reason" },
          ]}
          rows={rows}
        />
      </div>

      {err && <div className="error-text">{err}</div>}
      {msg && <div className="success-text">{msg}</div>}
    </>
  );
}
