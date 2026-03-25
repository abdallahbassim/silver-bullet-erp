import React, { useEffect, useState } from "react";
import { apiFetch } from "../api";
import DataTable from "../components/DataTable";

export default function PurchaseAgreementsPage() {
  const [scope, setScope] = useState({ companies: [], branches: [] });
  const [suppliers, setSuppliers] = useState([]);
  const [products, setProducts] = useState([]);
  const [rows, setRows] = useState([]);
  const [summary, setSummary] = useState({});
  const [items, setItems] = useState([]);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  const [form, setForm] = useState({
    agreement_code: "",
    supplier_id: "",
    company_id: "",
    branch_id: "",
    start_date: "",
    end_date: "",
    payment_terms: "",
    currency_code: "EGP",
    notes: "",
    product_id: "",
    agreed_price: "",
    min_qty: "",
    lead_time_days: "",
    item_notes: "",
  });

  function load() {
    Promise.all([
      apiFetch("/scope/options"),
      apiFetch("/suppliers"),
      apiFetch("/products"),
      apiFetch("/purchase-agreements/"),
      apiFetch("/purchase-agreements/summary"),
    ]).then(([sc, s, p, r, sm]) => {
      setScope({ companies: sc.companies || [], branches: sc.branches || [] });
      setSuppliers(s || []);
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
        agreed_price: Number(form.agreed_price || 0),
        min_qty: Number(form.min_qty || 0),
        lead_time_days: Number(form.lead_time_days || 0),
        notes: form.item_notes || null,
      }
    ]);
    setForm({
      ...form,
      product_id: "",
      agreed_price: "",
      min_qty: "",
      lead_time_days: "",
      item_notes: "",
    });
  }

  async function createAgreement(e) {
    e.preventDefault();
    try {
      setErr(""); setMsg("");
      const res = await apiFetch("/purchase-agreements/", {
        method: "POST",
        body: JSON.stringify({
          agreement_code: form.agreement_code,
          supplier_id: Number(form.supplier_id),
          company_id: form.company_id ? Number(form.company_id) : null,
          branch_id: form.branch_id ? Number(form.branch_id) : null,
          start_date: form.start_date ? new Date(form.start_date).toISOString() : null,
          end_date: form.end_date ? new Date(form.end_date).toISOString() : null,
          payment_terms: form.payment_terms || null,
          currency_code: form.currency_code || null,
          notes: form.notes || null,
          items,
        }),
      });
      setMsg(res.message);
      setItems([]);
      setForm({
        agreement_code: "", supplier_id: "", company_id: "", branch_id: "",
        start_date: "", end_date: "", payment_terms: "", currency_code: "EGP", notes: "",
        product_id: "", agreed_price: "", min_qty: "", lead_time_days: "", item_notes: "",
      });
      load();
    } catch (e) {
      setErr(e.message);
    }
  }

  async function setStatus(id, status) {
    try {
      const res = await apiFetch(`/purchase-agreements/${id}/update`, {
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
        <div className="kpi-card"><div>Agreements</div><strong>{summary.agreements_count || 0}</strong></div>
        <div className="kpi-card"><div>Active</div><strong>{summary.active_count || 0}</strong></div>
        <div className="kpi-card"><div>Items</div><strong>{summary.items_count || 0}</strong></div>
        <div className="kpi-card"><div>Avg Price</div><strong>{summary.average_agreed_price || 0}</strong></div>
      </div>

      <div className="grid-two">
        <div className="panel">
          <h3>Purchase Agreements</h3>
          <form className="form-grid" onSubmit={createAgreement}>
            <input placeholder="Agreement code" value={form.agreement_code} onChange={e => setForm({ ...form, agreement_code: e.target.value })} />
            <select value={form.supplier_id} onChange={e => setForm({ ...form, supplier_id: e.target.value })}>
              <option value="">Supplier</option>
              {suppliers.map(x => <option key={x.id} value={x.id}>{x.name}</option>)}
            </select>
            <select value={form.company_id} onChange={e => setForm({ ...form, company_id: e.target.value, branch_id: "" })}>
              <option value="">Company</option>
              {scope.companies.map(x => <option key={x.id} value={x.id}>{x.name}</option>)}
            </select>
            <select value={form.branch_id} onChange={e => setForm({ ...form, branch_id: e.target.value })}>
              <option value="">Branch</option>
              {branches.map(x => <option key={x.id} value={x.id}>{x.name}</option>)}
            </select>
            <input type="date" value={form.start_date} onChange={e => setForm({ ...form, start_date: e.target.value })} />
            <input type="date" value={form.end_date} onChange={e => setForm({ ...form, end_date: e.target.value })} />
            <input placeholder="Payment terms" value={form.payment_terms} onChange={e => setForm({ ...form, payment_terms: e.target.value })} />
            <input placeholder="Currency" value={form.currency_code} onChange={e => setForm({ ...form, currency_code: e.target.value })} />
            <input placeholder="Notes" value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} />

            <select value={form.product_id} onChange={e => setForm({ ...form, product_id: e.target.value })}>
              <option value="">Product</option>
              {products.map(x => <option key={x.id} value={x.id}>{x.part_number || x.name}</option>)}
            </select>
            <input placeholder="Agreed price" value={form.agreed_price} onChange={e => setForm({ ...form, agreed_price: e.target.value })} />
            <input placeholder="Min qty" value={form.min_qty} onChange={e => setForm({ ...form, min_qty: e.target.value })} />
            <input placeholder="Lead time days" value={form.lead_time_days} onChange={e => setForm({ ...form, lead_time_days: e.target.value })} />
            <input placeholder="Item notes" value={form.item_notes} onChange={e => setForm({ ...form, item_notes: e.target.value })} />
            <button className="secondary-btn" type="button" onClick={addItem}>Add Item</button>
            <button className="primary-btn" type="submit">Create Agreement</button>
          </form>
        </div>

        <div className="panel">
          <h3>Agreement Items</h3>
          <DataTable
            columns={[
              { key: "product_id", label: "Product" },
              { key: "agreed_price", label: "Price" },
              { key: "min_qty", label: "Min Qty" },
              { key: "lead_time_days", label: "Lead Time" },
              { key: "notes", label: "Notes" },
            ]}
            rows={items}
          />
        </div>
      </div>

      <div className="panel">
        <h3>Agreement Actions</h3>
        <div style={{ display: "grid", gap: 10, marginBottom: 12 }}>
          {rows.slice(0, 10).map(r => (
            <div key={r.id} className="search-item">
              <div className="header-row">
                <b>{r.agreement_code}</b>
                <span>{r.status}</span>
              </div>
              <div className="mobile-muted" style={{ marginTop: 6 }}>
                Supplier: {r.supplier_id} | {r.currency_code || "-"} | Items: {(r.items || []).length}
              </div>
              <div className="header-row" style={{ marginTop: 10 }}>
                <button className="secondary-btn" onClick={() => setStatus(r.id, "active")}>Activate</button>
                <button className="secondary-btn" onClick={() => setStatus(r.id, "expired")}>Expire</button>
                <button className="primary-btn" onClick={() => setStatus(r.id, "closed")}>Close</button>
              </div>
            </div>
          ))}
        </div>

        <DataTable
          columns={[
            { key: "agreement_code", label: "Code" },
            { key: "supplier_id", label: "Supplier" },
            { key: "payment_terms", label: "Payment Terms" },
            { key: "currency_code", label: "Currency" },
            { key: "status", label: "Status" },
          ]}
          rows={rows}
        />
      </div>

      {err && <div className="error-text">{err}</div>}
      {msg && <div className="success-text">{msg}</div>}
    </>
  );
}
