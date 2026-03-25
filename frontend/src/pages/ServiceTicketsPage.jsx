import React, { useEffect, useState } from "react";
import { apiFetch } from "../api";
import DataTable from "../components/DataTable";

export default function ServiceTicketsPage() {
  const [customers, setCustomers] = useState([]);
  const [warranties, setWarranties] = useState([]);
  const [products, setProducts] = useState([]);
  const [warehouses, setWarehouses] = useState([]);
  const [tickets, setTickets] = useState([]);
  const [items, setItems] = useState([]);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [form, setForm] = useState({
    customer_id: "",
    warranty_id: "",
    title: "",
    issue_description: "",
    priority: "normal",
    technician_name: "",
    product_id: "",
    warehouse_id: "",
    quantity: "",
  });

  function load() {
    Promise.all([
      apiFetch("/customers"),
      apiFetch("/warranty/"),
      apiFetch("/products"),
      apiFetch("/scope/options"),
      apiFetch("/service-tickets/"),
    ]).then(([c, w, p, sc, t]) => {
      setCustomers(c || []);
      setWarranties(w || []);
      setProducts(p || []);
      setWarehouses(sc.warehouses || []);
      setTickets(t || []);
    }).catch(e => setErr(e.message));
  }

  useEffect(() => { load(); }, []);

  function addPart() {
    if (!form.product_id || !form.quantity) return;
    setItems([
      ...items,
      {
        product_id: Number(form.product_id),
        warehouse_id: form.warehouse_id ? Number(form.warehouse_id) : null,
        quantity: Number(form.quantity),
      }
    ]);
    setForm({ ...form, product_id: "", warehouse_id: "", quantity: "" });
  }

  async function createTicket(e) {
    e.preventDefault();
    try {
      setErr(""); setMsg("");
      const res = await apiFetch("/service-tickets/", {
        method: "POST",
        body: JSON.stringify({
          customer_id: Number(form.customer_id),
          warranty_id: form.warranty_id ? Number(form.warranty_id) : null,
          title: form.title,
          issue_description: form.issue_description || null,
          priority: form.priority,
          technician_name: form.technician_name || null,
          parts: items,
        }),
      });
      setMsg(res.message);
      setItems([]);
      setForm({
        customer_id: "", warranty_id: "", title: "", issue_description: "",
        priority: "normal", technician_name: "", product_id: "", warehouse_id: "", quantity: ""
      });
      load();
    } catch (e) {
      setErr(e.message);
    }
  }

  async function consumeParts(id) {
    try {
      const res = await apiFetch(`/service-tickets/${id}/consume-parts`, { method: "POST" });
      setMsg(res.message);
      load();
    } catch (e) {
      setErr(e.message);
    }
  }

  async function setStatus(id, status) {
    try {
      const res = await apiFetch(`/service-tickets/${id}/update`, {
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
      <div className="grid-two">
        <div className="panel">
          <h3>Service Tickets</h3>
          <form className="form-grid" onSubmit={createTicket}>
            <select value={form.customer_id} onChange={e => setForm({ ...form, customer_id: e.target.value })}>
              <option value="">Customer</option>
              {customers.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <select value={form.warranty_id} onChange={e => setForm({ ...form, warranty_id: e.target.value })}>
              <option value="">Warranty</option>
              {warranties.map(w => <option key={w.id} value={w.id}>#{w.id} - {w.status}</option>)}
            </select>
            <input placeholder="Title" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })}/>
            <input placeholder="Issue description" value={form.issue_description} onChange={e => setForm({ ...form, issue_description: e.target.value })}/>
            <select value={form.priority} onChange={e => setForm({ ...form, priority: e.target.value })}>
              <option value="low">Low</option>
              <option value="normal">Normal</option>
              <option value="high">High</option>
            </select>
            <input placeholder="Technician name" value={form.technician_name} onChange={e => setForm({ ...form, technician_name: e.target.value })}/>

            <select value={form.product_id} onChange={e => setForm({ ...form, product_id: e.target.value })}>
              <option value="">Product</option>
              {products.map(p => <option key={p.id} value={p.id}>{p.part_number} - {p.name}</option>)}
            </select>
            <select value={form.warehouse_id} onChange={e => setForm({ ...form, warehouse_id: e.target.value })}>
              <option value="">Warehouse</option>
              {warehouses.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
            </select>
            <input placeholder="Quantity" value={form.quantity} onChange={e => setForm({ ...form, quantity: e.target.value })}/>
            <button type="button" className="secondary-btn" onClick={addPart}>Add Part</button>
            <button type="submit" className="primary-btn">Create Ticket</button>
          </form>

          <div style={{ marginTop: 12 }}>
            <DataTable
              columns={[
                { key: "product_id", label: "Product" },
                { key: "warehouse_id", label: "Warehouse" },
                { key: "quantity", label: "Qty" },
              ]}
              rows={items}
            />
          </div>
        </div>

        <div className="panel">
          <h3>Service Actions</h3>
          <div style={{ display: "grid", gap: 10 }}>
            {tickets.slice(0, 10).map(t => (
              <div key={t.id} className="search-item">
                <div className="header-row">
                  <b>#{t.id} — {t.title}</b>
                  <span>{t.status}</span>
                </div>
                <div className="mobile-muted" style={{ marginTop: 6 }}>{t.issue_description || "-"}</div>
                <div className="header-row" style={{ marginTop: 10 }}>
                  <button className="secondary-btn" onClick={() => setStatus(t.id, "assigned")}>Assign</button>
                  <button className="secondary-btn" onClick={() => setStatus(t.id, "in_progress")}>In Progress</button>
                  <button className="secondary-btn" onClick={() => consumeParts(t.id)}>Consume Parts</button>
                  <button className="primary-btn" onClick={() => setStatus(t.id, "done")}>Close</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="panel">
        <h3>Service Ticket List</h3>
        <DataTable
          columns={[
            { key: "id", label: "ID" },
            { key: "customer_id", label: "Customer" },
            { key: "warranty_id", label: "Warranty" },
            { key: "title", label: "Title" },
            { key: "status", label: "Status" },
            { key: "priority", label: "Priority" },
            { key: "technician_name", label: "Technician" },
          ]}
          rows={tickets}
        />
      </div>

      {err && <div className="error-text">{err}</div>}
      {msg && <div className="success-text">{msg}</div>}
    </>
  );
}
