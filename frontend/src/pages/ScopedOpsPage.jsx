import React, { useEffect, useState } from "react";
import { apiFetch, getToken } from "../api";
import { useTranslation } from "react-i18next";

export default function ScopedOpsPage() {
  const { t } = useTranslation();
  const [sales, setSales] = useState([]);
  const [purchases, setPurchases] = useState([]);
  const [products, setProducts] = useState([]);
  const [warehouses, setWarehouses] = useState([]);
  const [stockForm, setStockForm] = useState({ product_id: "", warehouse_id: "", quantity: "" });
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  function loadAll() {
    Promise.all([
      apiFetch("/sales/"),
      apiFetch("/purchases/"),
      apiFetch("/products"),
      apiFetch("/scope/options"),
    ])
      .then(([s, p, prod, scope]) => {
        setSales(s || []);
        setPurchases(p || []);
        setProducts(prod || []);
        setWarehouses(scope.warehouses || []);
      })
      .catch((err) => setError(err.message));
  }

  useEffect(() => { loadAll(); }, []);

  async function cancelSale(id) {
    try {
      setError(""); setMessage("");
      const res = await apiFetch(`/scoped-actions/sales/${id}/cancel`, { method: "POST" });
      setMessage(res.message);
      loadAll();
    } catch (err) { setError(err.message); }
  }

  async function cancelPurchase(id) {
    try {
      setError(""); setMessage("");
      const res = await apiFetch(`/scoped-actions/purchases/${id}/cancel`, { method: "POST" });
      setMessage(res.message);
      loadAll();
    } catch (err) { setError(err.message); }
  }

  async function setStock() {
    try {
      setError(""); setMessage("");
      const res = await apiFetch(`/scoped-actions/stock/${Number(stockForm.product_id)}/${Number(stockForm.warehouse_id)}/set`, {
        method: "POST",
        body: JSON.stringify({ quantity: Number(stockForm.quantity) }),
      });
      setMessage(res.message);
      setStockForm({ product_id: "", warehouse_id: "", quantity: "" });
    } catch (err) { setError(err.message); }
  }

  async function download(path, filename) {
    try {
      setError("");
      const response = await fetch(`http://127.0.0.1:8000${path}`, {
        headers: { Authorization: `Bearer ${getToken()}` },
      });
      if (!response.ok) throw new Error("Download failed");
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) { setError(err.message); }
  }

  return (
    <>
      <div className="grid-two">
        <div className="panel">
          <h3>{t("scopedDocuments")}</h3>
          <div className="table-placeholder">
            {sales.slice(0, 5).map((s) => (
              <div key={`sale-${s.id}`} className="header-row" style={{ marginBottom: 8 }}>
                <span>Sale #{s.id}</span>
                <button className="secondary-btn" onClick={() => download(`/scoped-documents/sales/${s.id}.pdf`, `sale_${s.id}.pdf`)}>{t("downloadPdf")}</button>
              </div>
            ))}
            {purchases.slice(0, 5).map((p) => (
              <div key={`purchase-${p.id}`} className="header-row" style={{ marginBottom: 8 }}>
                <span>Purchase #{p.id}</span>
                <button className="secondary-btn" onClick={() => download(`/scoped-documents/purchases/${p.id}.pdf`, `purchase_${p.id}.pdf`)}>{t("downloadPdf")}</button>
              </div>
            ))}
          </div>
        </div>

        <div className="panel">
          <h3>{t("scopedStockSet")}</h3>
          <div className="form-grid">
            <select value={stockForm.product_id} onChange={(e) => setStockForm({ ...stockForm, product_id: e.target.value })}>
              <option value="">{t("product")}</option>
              {products.map((p) => <option key={p.id} value={p.id}>{p.part_number} - {p.name}</option>)}
            </select>
            <select value={stockForm.warehouse_id} onChange={(e) => setStockForm({ ...stockForm, warehouse_id: e.target.value })}>
              <option value="">{t("warehouse")}</option>
              {warehouses.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
            </select>
            <input placeholder={t("quantity")} value={stockForm.quantity} onChange={(e) => setStockForm({ ...stockForm, quantity: e.target.value })} />
            <button className="primary-btn" onClick={setStock}>{t("setStock")}</button>
          </div>
        </div>
      </div>

      <div className="grid-two">
        <div className="panel">
          <h3>{t("sales")} {t("actions")}</h3>
          <div className="table-placeholder">
            {sales.slice(0, 10).map((s) => (
              <div key={s.id} className="header-row" style={{ marginBottom: 8 }}>
                <span>#{s.id} — {s.payment_status}</span>
                <button className="secondary-btn" onClick={() => cancelSale(s.id)}>{t("cancel")}</button>
              </div>
            ))}
          </div>
        </div>

        <div className="panel">
          <h3>{t("purchases")} {t("actions")}</h3>
          <div className="table-placeholder">
            {purchases.slice(0, 10).map((p) => (
              <div key={p.id} className="header-row" style={{ marginBottom: 8 }}>
                <span>#{p.id} — {p.payment_status}</span>
                <button className="secondary-btn" onClick={() => cancelPurchase(p.id)}>{t("cancel")}</button>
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
