import React, { useEffect, useState } from "react";
import { apiFetch } from "../api";
import DataTable from "../components/DataTable";
import { useTranslation } from "react-i18next";

export default function SalesPipelinePage() {
  const { t } = useTranslation();
  const [customers, setCustomers] = useState([]);
  const [warehouses, setWarehouses] = useState([]);
  const [products, setProducts] = useState([]);
  const [quotations, setQuotations] = useState([]);
  const [salesOrders, setSalesOrders] = useState([]);
  const [items, setItems] = useState([]);
  const [form, setForm] = useState({
    customer_id: "",
    warehouse_id: "",
    notes: "",
    product_id: "",
    quantity: "",
    unit_price: "",
  });
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  function loadAll() {
    Promise.all([
      apiFetch("/customers"),
      apiFetch("/scope/options"),
      apiFetch("/products"),
      apiFetch("/sales-pipeline/quotations"),
      apiFetch("/sales-pipeline/sales-orders"),
    ])
      .then(([c, sc, p, q, so]) => {
        setCustomers(c || []);
        setWarehouses(sc.warehouses || []);
        setProducts(p || []);
        setQuotations(q || []);
        setSalesOrders(so || []);
      })
      .catch((err) => setError(err.message));
  }

  useEffect(() => { loadAll(); }, []);

  function addItem() {
    if (!form.product_id || !form.quantity || !form.unit_price) return;
    setItems([
      ...items,
      {
        product_id: Number(form.product_id),
        quantity: Number(form.quantity),
        unit_price: Number(form.unit_price),
        line_total: Number(form.quantity) * Number(form.unit_price),
      },
    ]);
    setForm({ ...form, product_id: "", quantity: "", unit_price: "" });
  }

  async function createQuotation(e) {
    e.preventDefault()
    try {
      setError(""); setMessage("");
      const res = await apiFetch("/sales-pipeline/quotations", {
        method: "POST",
        body: JSON.stringify({
          customer_id: Number(form.customer_id),
          warehouse_id: form.warehouse_id ? Number(form.warehouse_id) : null,
          notes: form.notes || null,
          items,
        }),
      });
      setMessage(res.message);
      setItems([]);
      setForm({ customer_id: "", warehouse_id: "", notes: "", product_id: "", quantity: "", unit_price: "" });
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  }

  async function approveQuotation(id) {
    const res = await apiFetch(`/sales-pipeline/quotations/${id}/approve`, { method: "POST" });
    setMessage(res.message);
    loadAll();
  }

  async function convertQuotation(id) {
    const res = await apiFetch(`/sales-pipeline/quotations/${id}/to-sales-order`, { method: "POST" });
    setMessage(res.message);
    loadAll();
  }

  async function invoiceSalesOrder(id) {
    const res = await apiFetch(`/sales-pipeline/sales-orders/${id}/to-invoice`, { method: "POST" });
    setMessage(`${res.message} #${res.sale_id}`);
    loadAll();
  }

  return (
    <>
      <div className="grid-two">
        <div className="panel">
          <h3>{t("salesPipeline")}</h3>
          <form className="form-grid" onSubmit={createQuotation}>
            <select value={form.customer_id} onChange={(e) => setForm({ ...form, customer_id: e.target.value })}>
              <option value="">{t("customer")}</option>
              {customers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <select value={form.warehouse_id} onChange={(e) => setForm({ ...form, warehouse_id: e.target.value })}>
              <option value="">{t("warehouse")}</option>
              {warehouses.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
            </select>
            <input placeholder={t("note")} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />

            <select value={form.product_id} onChange={(e) => setForm({ ...form, product_id: e.target.value })}>
              <option value="">{t("product")}</option>
              {products.map((p) => <option key={p.id} value={p.id}>{p.part_number} - {p.name}</option>)}
            </select>
            <input placeholder={t("quantity")} value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} />
            <input placeholder={t("unitPrice")} value={form.unit_price} onChange={(e) => setForm({ ...form, unit_price: e.target.value })} />
            <button className="secondary-btn" type="button" onClick={addItem}>{t("addItem")}</button>
            <button className="primary-btn" type="submit">{t("createQuotation")}</button>
          </form>

          <div style={{ marginTop: 12 }}>
            <DataTable
              columns={[
                { key: "product_id", label: t("product") },
                { key: "quantity", label: t("quantity") },
                { key: "unit_price", label: t("unitPrice") },
                { key: "line_total", label: t("total") },
              ]}
              rows={items}
            />
          </div>
        </div>

        <div className="panel">
          <h3>{t("quotations")}</h3>
          <div style={{ display: "grid", gap: 10 }}>
            {quotations.map((q) => (
              <div key={q.id} className="search-item">
                <div className="header-row">
                  <b>#{q.id} — {q.status}</b>
                  <span>{q.total_amount}</span>
                </div>
                <div style={{ color: "var(--muted-text)", marginTop: 6 }}>{q.notes || "-"}</div>
                <div className="header-row" style={{ marginTop: 10 }}>
                  <button className="secondary-btn" onClick={() => approveQuotation(q.id)}>{t("approve")}</button>
                  <button className="primary-btn" onClick={() => convertQuotation(q.id)}>{t("convertToSalesOrder")}</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="panel">
        <h3>{t("salesOrders")}</h3>
        <div style={{ display: "grid", gap: 10 }}>
          {salesOrders.map((so) => (
            <div key={so.id} className="search-item">
              <div className="header-row">
                <b>#{so.id} — {so.status}</b>
                <span>{so.total_amount}</span>
              </div>
              <div style={{ color: "var(--muted-text)", marginTop: 6 }}>{so.notes || "-"}</div>
              <div className="header-row" style={{ marginTop: 10 }}>
                <button className="primary-btn" onClick={() => invoiceSalesOrder(so.id)}>{t("convertToInvoice")}</button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {error && <div className="error-text">{error}</div>}
      {message && <div className="success-text">{message}</div>}
    </>
  );
}
