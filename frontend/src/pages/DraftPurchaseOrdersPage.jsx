import React, { useEffect, useState } from "react";
import { apiFetch } from "../api";
import DataTable from "../components/DataTable";
import { useTranslation } from "react-i18next";

export default function DraftPurchaseOrdersPage() {
  const { t } = useTranslation();
  const [drafts, setDrafts] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [warehouses, setWarehouses] = useState([]);
  const [products, setProducts] = useState([]);
  const [form, setForm] = useState({
    supplier_id: "",
    warehouse_id: "",
    notes: "",
    product_id: "",
    quantity: "",
    estimated_unit_cost: "",
  });
  const [items, setItems] = useState([]);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  function loadAll() {
    Promise.all([
      apiFetch("/draft-purchase-orders/"),
      apiFetch("/suppliers"),
      apiFetch("/scope/options"),
      apiFetch("/products"),
    ])
      .then(([d, s, sc, p]) => {
        setDrafts(d || []);
        setSuppliers(s || []);
        setWarehouses(sc.warehouses || []);
        setProducts(p || []);
      })
      .catch((err) => setError(err.message));
  }

  useEffect(() => {
    loadAll();
  }, []);

  function addItem() {
    if (!form.product_id || !form.quantity || !form.estimated_unit_cost) return;
    setItems([
      ...items,
      {
        product_id: Number(form.product_id),
        quantity: Number(form.quantity),
        estimated_unit_cost: Number(form.estimated_unit_cost),
        estimated_total_cost: Number(form.quantity) * Number(form.estimated_unit_cost),
      },
    ]);
    setForm({ ...form, product_id: "", quantity: "", estimated_unit_cost: "" });
  }

  async function saveDraft(e) {
    e.preventDefault();
    try {
      setError(""); setMessage("");
      const res = await apiFetch("/draft-purchase-orders/", {
        method: "POST",
        body: JSON.stringify({
          supplier_id: form.supplier_id ? Number(form.supplier_id) : null,
          warehouse_id: form.warehouse_id ? Number(form.warehouse_id) : null,
          notes: form.notes || null,
          items,
        }),
      });
      setMessage(res.message);
      setItems([]);
      setForm({ supplier_id: "", warehouse_id: "", notes: "", product_id: "", quantity: "", estimated_unit_cost: "" });
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  }

  async function approveDraft(id) {
    const res = await apiFetch(`/draft-purchase-orders/${id}/approve`, { method: "POST" });
    setMessage(res.message);
    loadAll();
  }

  async function convertDraft(id) {
    const res = await apiFetch(`/draft-purchase-orders/${id}/convert`, { method: "POST" });
    setMessage(`${res.message} #${res.purchase_id}`);
    loadAll();
  }

  return (
    <>
      <div className="grid-two">
        <div className="panel">
          <h3>{t("draftPurchaseOrders")}</h3>
          <form className="form-grid" onSubmit={saveDraft}>
            <select value={form.supplier_id} onChange={(e) => setForm({ ...form, supplier_id: e.target.value })}>
              <option value="">{t("supplier")}</option>
              {suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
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
            <input placeholder={t("estimatedUnitCost")} value={form.estimated_unit_cost} onChange={(e) => setForm({ ...form, estimated_unit_cost: e.target.value })} />
            <button className="secondary-btn" type="button" onClick={addItem}>{t("addItem")}</button>
            <button className="primary-btn" type="submit">{t("saveDraft")}</button>
          </form>

          <div style={{ marginTop: 12 }}>
            <DataTable
              columns={[
                { key: "product_id", label: t("product") },
                { key: "quantity", label: t("quantity") },
                { key: "estimated_unit_cost", label: t("estimatedUnitCost") },
                { key: "estimated_total_cost", label: t("estimatedTotalCost") },
              ]}
              rows={items}
            />
          </div>
        </div>

        <div className="panel">
          <h3>{t("existingDrafts")}</h3>
          <div style={{ display: "grid", gap: 10 }}>
            {drafts.map((d) => (
              <div key={d.id} className="search-item">
                <div className="header-row">
                  <b>#{d.id} — {d.status}</b>
                  <span>{t("estimatedTotalCost")}: {d.total_estimated_cost}</span>
                </div>
                <div style={{ color: "var(--muted-text)", marginTop: 6 }}>{d.notes || "-"}</div>
                <div style={{ marginTop: 10 }}>
                  <DataTable
                    columns={[
                      { key: "product_id", label: t("product") },
                      { key: "quantity", label: t("quantity") },
                      { key: "estimated_unit_cost", label: t("estimatedUnitCost") },
                    ]}
                    rows={d.items || []}
                  />
                </div>
                <div className="header-row" style={{ marginTop: 10 }}>
                  <button className="secondary-btn" onClick={() => approveDraft(d.id)}>{t("approve")}</button>
                  <button className="primary-btn" onClick={() => convertDraft(d.id)}>{t("convertToPurchase")}</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {error && <div className="error-text">{error}</div>}
      {message && <div className="success-text">{message}</div>}
    </>
  );
}
