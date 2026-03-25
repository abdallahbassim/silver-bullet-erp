import React, { useEffect, useState } from "react";
import { apiFetch } from "../api";
import DataTable from "../components/DataTable";
import { useTranslation } from "react-i18next";
import BarcodeScannerComponent from "react-qr-barcode-scanner";

export default function StockPage() {
  const { t } = useTranslation();
  const [products, setProducts] = useState([]);
  const [warehouses, setWarehouses] = useState([]);
  const [rows, setRows] = useState([]);
  const [addForm, setAddForm] = useState({ product_id: "", warehouse_id: "", quantity: "" });
  const [transferForm, setTransferForm] = useState({ product_id: "", from_warehouse: "", to_warehouse: "", quantity: "" });
  const [lookupCode, setLookupCode] = useState("");
  const [showScanner, setShowScanner] = useState(false);
  const [productPreview, setProductPreview] = useState(null);
  const [lastScan, setLastScan] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  function loadAll() {
    Promise.all([apiFetch("/products"), apiFetch("/warehouses"), apiFetch("/stock")])
      .then(([p, w, s]) => {
        setProducts(p);
        setWarehouses(w);
        setRows(s);
      })
      .catch((err) => setError(err.message));
  }

  useEffect(() => {
    loadAll();
  }, []);

  async function lookupAndSelect(code) {
    try {
      setError("");
      setLastScan(code);
      const product = await apiFetch(`/products/by-code/${encodeURIComponent(code)}`);
      setProductPreview(product);
      setAddForm((prev) => ({ ...prev, product_id: String(product.id) }));
      setTransferForm((prev) => ({ ...prev, product_id: String(product.id) }));
      setMessage(`${t("selectedProduct")}: ${product.part_number} - ${product.name}`);
    } catch (err) {
      setError(err.message);
      setProductPreview(null);
    }
  }

  async function manualLookupSubmit(e) {
    e.preventDefault();
    if (!lookupCode.trim()) return;
    await lookupAndSelect(lookupCode.trim());
    setLookupCode("");
  }

  async function addStock(e) {
    e.preventDefault();
    try {
      setError(""); setMessage("");
      await apiFetch("/stock/add", {
        method: "POST",
        body: JSON.stringify({
          product_id: Number(addForm.product_id),
          warehouse_id: Number(addForm.warehouse_id),
          quantity: Number(addForm.quantity),
        }),
      });
      setMessage(t("saved"));
      setAddForm({ product_id: "", warehouse_id: "", quantity: "" });
      setProductPreview(null);
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  }

  async function transferStock(e) {
    e.preventDefault();
    try {
      setError(""); setMessage("");
      await apiFetch("/stock/transfer", {
        method: "POST",
        body: JSON.stringify({
          product_id: Number(transferForm.product_id),
          from_warehouse: Number(transferForm.from_warehouse),
          to_warehouse: Number(transferForm.to_warehouse),
          quantity: Number(transferForm.quantity),
        }),
      });
      setMessage(t("saved"));
      setTransferForm({ product_id: "", from_warehouse: "", to_warehouse: "", quantity: "" });
      setProductPreview(null);
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <>
      <div className="panel">
        <div className="header-row">
          <h3 style={{ margin: 0 }}>{t("stockScanner")}</h3>
          <button className="secondary-btn" type="button" onClick={() => setShowScanner(!showScanner)}>
            {showScanner ? t("hideScanner") : t("openScanner")}
          </button>
        </div>

        <form className="header-row" onSubmit={manualLookupSubmit} style={{ marginTop: 12 }}>
          <input
            style={{ flex: 1 }}
            placeholder={t("scanOrEnterCode")}
            value={lookupCode}
            onChange={(e) => setLookupCode(e.target.value)}
          />
          <button className="secondary-btn" type="submit">{t("search")}</button>
        </form>

        {showScanner && (
          <div style={{ maxWidth: 520, marginTop: 12 }}>
            <BarcodeScannerComponent
              width={500}
              height={280}
              onUpdate={(err, res) => {
                if (res?.text && res.text !== lastScan) {
                  lookupAndSelect(res.text);
                }
              }}
            />
          </div>
        )}

        {productPreview && (
          <div className="search-item" style={{ marginTop: 12 }}>
            <div><b>{productPreview.part_number}</b> - {productPreview.name}</div>
            <div style={{ color: "#6b7280", fontSize: 12 }}>{t("barcode")}: {productPreview.barcode || "-"}</div>
            {productPreview.image_path && (
              <img src={`http://127.0.0.1:8000${productPreview.image_path}`} alt="product" style={{ maxHeight: 100, marginTop: 8, borderRadius: 10 }} />
            )}
          </div>
        )}
      </div>

      <div className="grid-two">
        <div className="panel">
          <h3>{t("addStock")}</h3>
          <form className="form-grid" onSubmit={addStock}>
            <select value={addForm.product_id} onChange={(e) => setAddForm({ ...addForm, product_id: e.target.value })}>
              <option value="">{t("product")}</option>
              {products.map((p) => <option key={p.id} value={p.id}>{p.part_number} - {p.name}</option>)}
            </select>
            <select value={addForm.warehouse_id} onChange={(e) => setAddForm({ ...addForm, warehouse_id: e.target.value })}>
              <option value="">{t("warehouse")}</option>
              {warehouses.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
            </select>
            <input placeholder={t("quantity")} value={addForm.quantity} onChange={(e) => setAddForm({ ...addForm, quantity: e.target.value })} />
            <button className="primary-btn" type="submit">{t("save")}</button>
          </form>
        </div>

        <div className="panel">
          <h3>{t("transferStock")}</h3>
          <form className="form-grid" onSubmit={transferStock}>
            <select value={transferForm.product_id} onChange={(e) => setTransferForm({ ...transferForm, product_id: e.target.value })}>
              <option value="">{t("product")}</option>
              {products.map((p) => <option key={p.id} value={p.id}>{p.part_number} - {p.name}</option>)}
            </select>
            <select value={transferForm.from_warehouse} onChange={(e) => setTransferForm({ ...transferForm, from_warehouse: e.target.value })}>
              <option value="">{t("fromWarehouse")}</option>
              {warehouses.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
            </select>
            <select value={transferForm.to_warehouse} onChange={(e) => setTransferForm({ ...transferForm, to_warehouse: e.target.value })}>
              <option value="">{t("toWarehouse")}</option>
              {warehouses.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
            </select>
            <input placeholder={t("quantity")} value={transferForm.quantity} onChange={(e) => setTransferForm({ ...transferForm, quantity: e.target.value })} />
            <button className="primary-btn" type="submit">{t("save")}</button>
          </form>
        </div>
      </div>

      {error && <div className="error-text">{error}</div>}
      {message && <div className="success-text">{message}</div>}

      <div className="panel">
        <DataTable
          columns={[
            { key: "id", label: "ID" },
            { key: "product_id", label: t("product") },
            { key: "warehouse_id", label: t("warehouse") },
            { key: "quantity", label: t("quantity") },
          ]}
          rows={rows}
        />
      </div>
    </>
  );
}
