import React, { useEffect, useState } from "react";
import { apiFetch } from "../api";
import DataTable from "../components/DataTable";

export default function PurchaseRequestsPage() {
  const [suppliers, setSuppliers] = useState([]);
  const [warehouses, setWarehouses] = useState([]);
  const [products, setProducts] = useState([]);
  const [rows, setRows] = useState([]);
  const [items, setItems] = useState([]);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [form, setForm] = useState({
    supplier_id: "",
    warehouse_id: "",
    notes: "",
    product_id: "",
    quantity: "",
    estimated_unit_cost: "",
  });

  function load() {
    Promise.all([
      apiFetch("/suppliers"),
      apiFetch("/scope/options"),
      apiFetch("/products"),
      apiFetch("/purchase-requests/"),
    ]).then(([s, sc, p, r]) => {
      setSuppliers(s || []);
      setWarehouses(sc.warehouses || []);
      setProducts(p || []);
      setRows(r || []);
    }).catch(e => setErr(e.message));
  }

  useEffect(() => { load(); }, []);

  function addItem() {
    if (!form.product_id || !form.quantity || !form.estimated_unit_cost) return;
    setItems([
      ...items,
      {
        product_id: Number(form.product_id),
        quantity: Number(form.quantity),
        estimated_unit_cost: Number(form.estimated_unit_cost),
        estimated_total_cost: Number(form.quantity) * Number(form.estimated_unit_cost),
      }
    ]);
    setForm({ ...form, product_id: "", quantity: "", estimated_unit_cost: "" });
  }

  async function createRequest(e) {
    e.preventDefault();
    try {
      setErr(""); setMsg("");
      const res = await apiFetch("/purchase-requests/", {
        method: "POST",
        body: JSON.stringify({
          supplier_id: form.supplier_id ? Number(form.supplier_id) : null,
          warehouse_id: form.warehouse_id ? Number(form.warehouse_id) : null,
          notes: form.notes || null,
          items,
        }),
      });
      setMsg(res.message);
      setItems([]);
      setForm({
        supplier_id: "", warehouse_id: "", notes: "", product_id: "", quantity: "", estimated_unit_cost: "",
      });
      load();
    } catch (e) {
      setErr(e.message);
    }
  }

  async function action(id, kind) {
    try {
      const res = await apiFetch(`/purchase-requests/${id}/${kind}`, { method: "POST" });
      setMsg(res.message);
      load();
    } catch (e) {
      setErr(e.message);
    }
  }

  return (
    <>
      <div className="grid-two">
        <div className="panel">
          <h3>Purchase Requests</h3>
          <form className="form-grid" onSubmit={createRequest}>
            <select value={form.supplier_id} onChange={e => setForm({ ...form, supplier_id: e.target.value })}>
              <option value="">Supplier</option>
              {suppliers.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
            <select value={form.warehouse_id} onChange={e => setForm({ ...form, warehouse_id: e.target.value })}>
              <option value="">Warehouse</option>
              {warehouses.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
            </select>
            <input placeholder="Notes" value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} />

            <select value={form.product_id} onChange={e => setForm({ ...form, product_id: e.target.value })}>
              <option value="">Product</option>
              {products.map(p => <option key={p.id} value={p.id}>{p.part_number} - {p.name}</option>)}
            </select>
            <input placeholder="Quantity" value={form.quantity} onChange={e => setForm({ ...form, quantity: e.target.value })} />
            <input placeholder="Estimated unit cost" value={form.estimated_unit_cost} onChange={e => setForm({ ...form, estimated_unit_cost: e.target.value })} />

            <button type="button" className="secondary-btn" onClick={addItem}>Add Item</button>
            <button type="submit" className="primary-btn">Create Request</button>
          </form>

          <div style={{ marginTop: 12 }}>
            <DataTable
              columns={[
                { key: "product_id", label: "Product" },
                { key: "quantity", label: "Qty" },
                { key: "estimated_unit_cost", label: "Estimated Cost" },
                { key: "estimated_total_cost", label: "Total" },
              ]}
              rows={items}
            />
          </div>
        </div>

        <div className="panel">
          <h3>Request Actions</h3>
          <div style={{ display: "grid", gap: 10 }}>
            {rows.slice(0, 10).map(r => (
              <div key={r.id} className="search-item">
                <div className="header-row">
                  <b>#{r.id}</b>
                  <span>{r.status}</span>
                </div>
                <div className="mobile-muted" style={{ marginTop: 6 }}>{r.notes || "-"}</div>
                <div className="header-row" style={{ marginTop: 10 }}>
                  <button className="secondary-btn" onClick={() => action(r.id, "submit")}>Submit</button>
                  <button className="secondary-btn" onClick={() => action(r.id, "approve")}>Approve</button>
                  <button className="secondary-btn" onClick={() => action(r.id, "reject")}>Reject</button>
                  <button className="primary-btn" onClick={() => action(r.id, "to-draft-po")}>To Draft PO</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="panel">
        <h3>Purchase Request List</h3>
        <DataTable
          columns={[
            { key: "id", label: "ID" },
            { key: "supplier_id", label: "Supplier" },
            { key: "warehouse_id", label: "Warehouse" },
            { key: "status", label: "Status" },
            { key: "total_estimated_cost", label: "Total Estimated" },
            { key: "notes", label: "Notes" },
          ]}
          rows={rows}
        />
      </div>

      {err && <div className="error-text">{err}</div>}
      {msg && <div className="success-text">{msg}</div>}
    </>
  );
}
