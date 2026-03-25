import React, { useEffect, useState } from "react";
import { apiFetch } from "../api";
import DataTable from "../components/DataTable";

export default function SupplierPerformancePage() {
  const [summary, setSummary] = useState({ rows: [] });
  const [history, setHistory] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [products, setProducts] = useState([]);
  const [comparison, setComparison] = useState([]);
  const [selectedProduct, setSelectedProduct] = useState("");
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [form, setForm] = useState({
    supplier_id: "",
    product_id: "",
    unit_price: "",
    lead_time_days: "",
    notes: "",
  });

  function load() {
    Promise.all([
      apiFetch("/supplier-performance/summary"),
      apiFetch("/supplier-performance/price-history"),
      apiFetch("/suppliers"),
      apiFetch("/products"),
    ]).then(([s, h, sup, prod]) => {
      setSummary(s || { rows: [] });
      setHistory(h || []);
      setSuppliers(sup || []);
      setProducts(prod || []);
    }).catch(e => setErr(e.message));
  }

  useEffect(() => { load(); }, []);

  async function savePrice(e) {
    e.preventDefault();
    try {
      setErr(""); setMsg("");
      const res = await apiFetch("/supplier-performance/price-history", {
        method: "POST",
        body: JSON.stringify({
          supplier_id: Number(form.supplier_id),
          product_id: Number(form.product_id),
          unit_price: Number(form.unit_price),
          lead_time_days: Number(form.lead_time_days || 0),
          notes: form.notes || null,
        }),
      });
      setMsg(res.message);
      setForm({ supplier_id: "", product_id: "", unit_price: "", lead_time_days: "", notes: "" });
      load();
    } catch (e) {
      setErr(e.message);
    }
  }

  async function loadComparison() {
    if (!selectedProduct) return;
    try {
      const res = await apiFetch(`/supplier-performance/product-comparison/${selectedProduct}`);
      setComparison(res || []);
    } catch (e) {
      setErr(e.message);
    }
  }

  return (
    <>
      <div className="kpi-grid">
        <div className="kpi-card"><div>Top by Value</div><strong>{summary.top_supplier_by_value?.supplier_name || "-"}</strong></div>
        <div className="kpi-card"><div>Top by Orders</div><strong>{summary.top_supplier_by_orders?.supplier_name || "-"}</strong></div>
      </div>

      <div className="grid-two">
        <div className="panel">
          <h3>Supplier Performance</h3>
          <DataTable
            columns={[
              { key: "supplier_name", label: "Supplier" },
              { key: "total_orders", label: "Orders" },
              { key: "total_value", label: "Total Value" },
              { key: "total_paid", label: "Paid" },
              { key: "unpaid_value", label: "Unpaid" },
            ]}
            rows={summary.rows || []}
          />
        </div>

        <div className="panel">
          <h3>Price History Entry</h3>
          <form className="form-grid" onSubmit={savePrice}>
            <select value={form.supplier_id} onChange={e => setForm({ ...form, supplier_id: e.target.value })}>
              <option value="">Supplier</option>
              {suppliers.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
            <select value={form.product_id} onChange={e => setForm({ ...form, product_id: e.target.value })}>
              <option value="">Product</option>
              {products.map(p => <option key={p.id} value={p.id}>{p.part_number} - {p.name}</option>)}
            </select>
            <input placeholder="Unit price" value={form.unit_price} onChange={e => setForm({ ...form, unit_price: e.target.value })} />
            <input placeholder="Lead time days" value={form.lead_time_days} onChange={e => setForm({ ...form, lead_time_days: e.target.value })} />
            <input placeholder="Notes" value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} />
            <button className="primary-btn" type="submit">Save Price</button>
          </form>
        </div>
      </div>

      <div className="panel">
        <h3>Product Supplier Comparison</h3>
        <div className="header-row" style={{ marginBottom: 12 }}>
          <select value={selectedProduct} onChange={e => setSelectedProduct(e.target.value)}>
            <option value="">Product</option>
            {products.map(p => <option key={p.id} value={p.id}>{p.part_number} - {p.name}</option>)}
          </select>
          <button className="primary-btn" onClick={loadComparison}>Compare</button>
        </div>
        <DataTable
          columns={[
            { key: "supplier_id", label: "Supplier" },
            { key: "unit_price", label: "Unit Price" },
            { key: "lead_time_days", label: "Lead Time" },
            { key: "notes", label: "Notes" },
          ]}
          rows={comparison}
        />
      </div>

      <div className="panel">
        <h3>Price History</h3>
        <DataTable
          columns={[
            { key: "supplier_id", label: "Supplier" },
            { key: "product_id", label: "Product" },
            { key: "unit_price", label: "Unit Price" },
            { key: "lead_time_days", label: "Lead Time" },
            { key: "notes", label: "Notes" },
          ]}
          rows={history}
        />
      </div>

      {err && <div className="error-text">{err}</div>}
      {msg && <div className="success-text">{msg}</div>}
    </>
  );
}
