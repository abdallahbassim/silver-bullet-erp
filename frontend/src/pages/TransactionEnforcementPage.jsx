import React, { useEffect, useState } from "react";
import { apiFetch } from "../api";
import { useTranslation } from "react-i18next";

export default function TransactionEnforcementPage() {
  const { t } = useTranslation();
  const [products, setProducts] = useState([]);
  const [warehouses, setWarehouses] = useState([]);
  const [sale, setSale] = useState({ warehouse_id: "" });
  const [purchase, setPurchase] = useState({ warehouse_id: "" });
  const [adjust, setAdjust] = useState({ product_id: "", warehouse_id: "", quantity: "", note: "" });
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  useEffect(() => {
    Promise.all([apiFetch("/products"), apiFetch("/scope/options")])
      .then(([p, s]) => {
        setProducts(p || []);
        setWarehouses(s.warehouses || []);
      })
      .catch((e) => setErr(e.message));
  }, []);

  async function validateSale() {
    try {
      setErr(""); setMsg("");
      const res = await apiFetch("/scope-enforcement/validate-sale", { method: "POST", body: JSON.stringify({ warehouse_id: Number(sale.warehouse_id) }) });
      setMsg(res.message);
    } catch (e) { setErr(e.message); }
  }

  async function validatePurchase() {
    try {
      setErr(""); setMsg("");
      const res = await apiFetch("/scope-enforcement/validate-purchase", { method: "POST", body: JSON.stringify({ warehouse_id: Number(purchase.warehouse_id) }) });
      setMsg(res.message);
    } catch (e) { setErr(e.message); }
  }

  async function doAdjust() {
    try {
      setErr(""); setMsg("");
      const res = await apiFetch("/stock-actions/adjust", {
        method: "POST",
        body: JSON.stringify({
          product_id: Number(adjust.product_id),
          warehouse_id: Number(adjust.warehouse_id),
          quantity: Number(adjust.quantity),
          note: adjust.note || null,
        }),
      });
      setMsg(res.message);
      setAdjust({ product_id: "", warehouse_id: "", quantity: "", note: "" });
    } catch (e) { setErr(e.message); }
  }

  return (
    <>
      <div className="grid-two">
        <div className="panel">
          <h3>{t("transactionScopeChecks")}</h3>
          <div className="form-grid">
            <select value={sale.warehouse_id} onChange={(e) => setSale({ warehouse_id: e.target.value })}>
              <option value="">{t("warehouse")}</option>
              {warehouses.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
            </select>
            <button className="primary-btn" onClick={validateSale}>{t("validate")} {t("sales")}</button>

            <select value={purchase.warehouse_id} onChange={(e) => setPurchase({ warehouse_id: e.target.value })}>
              <option value="">{t("warehouse")}</option>
              {warehouses.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
            </select>
            <button className="primary-btn" onClick={validatePurchase}>{t("validate")} {t("purchases")}</button>
          </div>
        </div>

        <div className="panel">
          <h3>{t("stockAdjustment")}</h3>
          <div className="form-grid">
            <select value={adjust.product_id} onChange={(e) => setAdjust({ ...adjust, product_id: e.target.value })}>
              <option value="">{t("product")}</option>
              {products.map((p) => <option key={p.id} value={p.id}>{p.part_number} - {p.name}</option>)}
            </select>
            <select value={adjust.warehouse_id} onChange={(e) => setAdjust({ ...adjust, warehouse_id: e.target.value })}>
              <option value="">{t("warehouse")}</option>
              {warehouses.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
            </select>
            <input placeholder={t("quantity")} value={adjust.quantity} onChange={(e) => setAdjust({ ...adjust, quantity: e.target.value })} />
            <input placeholder={t("note")} value={adjust.note} onChange={(e) => setAdjust({ ...adjust, note: e.target.value })} />
            <button className="primary-btn" onClick={doAdjust}>{t("applyAdjustment")}</button>
          </div>
        </div>
      </div>

      {err && <div className="error-text">{err}</div>}
      {msg && <div className="success-text">{msg}</div>}
    </>
  );
}
