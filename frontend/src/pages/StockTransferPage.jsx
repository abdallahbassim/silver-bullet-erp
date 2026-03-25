import React, { useEffect, useState } from "react";
import { apiFetch } from "../api";
import DataTable from "../components/DataTable";
import { useTranslation } from "react-i18next";

export default function StockTransferPage() {
  const { t } = useTranslation();
  const [products, setProducts] = useState([]);
  const [warehouses, setWarehouses] = useState([]);
  const [preview, setPreview] = useState(null);
  const [form, setForm] = useState({ product_id: "", from_warehouse: "", to_warehouse: "", quantity: "" });
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  function loadBase() {
    Promise.all([
      apiFetch("/products"),
      apiFetch("/stock-transfer/warehouses"),
    ])
      .then(([p, w]) => {
        setProducts(p || []);
        setWarehouses(w || []);
      })
      .catch((err) => setError(err.message));
  }

  useEffect(() => {
    loadBase();
  }, []);

  async function loadPreview(productId) {
    try {
      setError("");
      if (!productId) {
        setPreview(null);
        return;
      }
      const data = await apiFetch(`/stock-transfer/product-stock/${productId}`);
      setPreview(data);
    } catch (err) {
      setError(err.message);
    }
  }

  async function submit(e) {
    e.preventDefault();
    try {
      setError(""); setMessage("");
      await apiFetch("/stock-transfer/move", {
        method: "POST",
        body: JSON.stringify({
          product_id: Number(form.product_id),
          from_warehouse: Number(form.from_warehouse),
          to_warehouse: Number(form.to_warehouse),
          quantity: Number(form.quantity),
        }),
      });
      setMessage(t("stockMoved"));
      const pid = form.product_id;
      setForm({ product_id: pid, from_warehouse: "", to_warehouse: "", quantity: "" });
      loadPreview(pid);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <>
      <div className="panel">
        <h3>{t("stockTransfer")}</h3>
        <form className="form-grid" onSubmit={submit}>
          <select
            value={form.product_id}
            onChange={(e) => {
              const value = e.target.value;
              setForm({ ...form, product_id: value });
              loadPreview(value);
            }}
          >
            <option value="">{t("product")}</option>
            {products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.part_number} - {p.name}
              </option>
            ))}
          </select>

          <select value={form.from_warehouse} onChange={(e) => setForm({ ...form, from_warehouse: e.target.value })}>
            <option value="">{t("fromWarehouse")}</option>
            {warehouses.map((w) => (
              <option key={w.id} value={w.id}>
                {w.name}{w.branch_name ? ` - ${w.branch_name}` : ""}
              </option>
            ))}
          </select>

          <select value={form.to_warehouse} onChange={(e) => setForm({ ...form, to_warehouse: e.target.value })}>
            <option value="">{t("toWarehouse")}</option>
            {warehouses.map((w) => (
              <option key={w.id} value={w.id}>
                {w.name}{w.branch_name ? ` - ${w.branch_name}` : ""}
              </option>
            ))}
          </select>

          <input
            placeholder={t("quantity")}
            value={form.quantity}
            onChange={(e) => setForm({ ...form, quantity: e.target.value })}
          />

          <button className="primary-btn" type="submit">{t("moveStock")}</button>
        </form>

        {error && <div className="error-text">{error}</div>}
        {message && <div className="success-text">{message}</div>}
      </div>

      <div className="panel">
        <h3>{t("stockByWarehouseBranch")}</h3>
        <DataTable
          columns={[
            { key: "warehouse_name", label: t("warehouse") },
            { key: "branch_name", label: t("branch") },
            { key: "quantity", label: t("quantity") },
          ]}
          rows={preview?.stock || []}
        />
      </div>
    </>
  );
}
