import React, { useEffect, useMemo, useState } from "react";
import BarcodeScannerComponent from "react-qr-barcode-scanner";
import { apiFetch } from "../api";
import { useTranslation } from "react-i18next";

function QtyButton({ onClick, children }) {
  return (
    <button type="button" className="secondary-btn" onClick={onClick} style={{ minWidth: 42 }}>
      {children}
    </button>
  );
}

export default function MobileSalesPage() {
  const { t } = useTranslation();
  const [customers, setCustomers] = useState([]);
  const [warehouses, setWarehouses] = useState([]);
  const [header, setHeader] = useState({ customer_id: "", warehouse_id: "", paid_amount: "" });
  const [items, setItems] = useState([]);
  const [showScanner, setShowScanner] = useState(true);
  const [lastScan, setLastScan] = useState("");
  const [manualCode, setManualCode] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([apiFetch("/customers"), apiFetch("/warehouses")])
      .then(([c, w]) => {
        setCustomers(c);
        setWarehouses(w);
      })
      .catch((err) => setError(err.message));
  }, []);

  function addProduct(product) {
    const idx = items.findIndex((x) => Number(x.product_id) === Number(product.id));
    if (idx >= 0) {
      const copy = [...items];
      copy[idx].quantity += 1;
      setItems(copy);
    } else {
      setItems([
        ...items,
        {
          product_id: product.id,
          part_number: product.part_number,
          name: product.name,
          quantity: 1,
          unit_price: Number(product.sale_price || 0),
          image_path: product.image_path || "",
        },
      ]);
    }
    setMessage(`${t("addedByScan")}: ${product.part_number}`);
  }

  async function lookupAndAdd(code) {
    try {
      setError("");
      setLastScan(code);
      const product = await apiFetch(`/products/by-code/${encodeURIComponent(code)}`);
      addProduct(product);
    } catch (err) {
      setError(err.message);
    }
  }

  async function onManualSubmit(e) {
    e.preventDefault();
    if (!manualCode.trim()) return;
    await lookupAndAdd(manualCode.trim());
    setManualCode("");
  }

  function changeQty(index, delta) {
    const copy = [...items];
    copy[index].quantity = Math.max(1, Number(copy[index].quantity || 1) + delta);
    setItems(copy);
  }

  function removeItem(index) {
    setItems(items.filter((_, i) => i !== index));
  }

  const total = useMemo(
    () => items.reduce((sum, item) => sum + Number(item.quantity || 0) * Number(item.unit_price || 0), 0),
    [items]
  );

  async function submitSale() {
    try {
      setError("");
      setMessage("");
      if (!header.customer_id || !header.warehouse_id) throw new Error(t("selectCustomerWarehouse"));
      if (!items.length) throw new Error(t("addAtLeastOneItem"));

      await apiFetch("/sales/", {
        method: "POST",
        body: JSON.stringify({
          customer_id: Number(header.customer_id),
          warehouse_id: Number(header.warehouse_id),
          paid_amount: Number(header.paid_amount || 0),
          items: items.map((item) => ({
            product_id: Number(item.product_id),
            quantity: Number(item.quantity),
            unit_price: Number(item.unit_price),
          })),
        }),
      });

      setMessage(t("saleCreated"));
      setItems([]);
      setHeader({ customer_id: "", warehouse_id: "", paid_amount: "" });
      setLastScan("");
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="mobile-shell">
      <div className="mobile-card">
        <div className="header-row">
          <h3 style={{ margin: 0 }}>{t("mobileSales")}</h3>
          <button className="secondary-btn" type="button" onClick={() => setShowScanner(!showScanner)}>
            {showScanner ? t("hideScanner") : t("openScanner")}
          </button>
        </div>

        <div className="mobile-form-grid" style={{ marginTop: 12 }}>
          <select value={header.customer_id} onChange={(e) => setHeader({ ...header, customer_id: e.target.value })}>
            <option value="">{t("customer")}</option>
            {customers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <select value={header.warehouse_id} onChange={(e) => setHeader({ ...header, warehouse_id: e.target.value })}>
            <option value="">{t("warehouse")}</option>
            {warehouses.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
          </select>
          <input
            placeholder={t("paid")}
            value={header.paid_amount}
            onChange={(e) => setHeader({ ...header, paid_amount: e.target.value })}
          />
        </div>

        <form className="header-row" onSubmit={onManualSubmit} style={{ marginTop: 12 }}>
          <input
            style={{ flex: 1 }}
            placeholder={t("scanOrEnterCode")}
            value={manualCode}
            onChange={(e) => setManualCode(e.target.value)}
          />
          <button className="primary-btn" type="submit">{t("addByCode")}</button>
        </form>

        {showScanner && (
          <div style={{ marginTop: 12 }}>
            <BarcodeScannerComponent
              width={420}
              height={260}
              onUpdate={(err, res) => {
                if (res?.text && res.text !== lastScan) {
                  lookupAndAdd(res.text);
                }
              }}
            />
          </div>
        )}

        {lastScan && (
          <div style={{ marginTop: 8, color: "#6b7280", fontSize: 13 }}>
            {t("lastScannedCode")}: {lastScan}
          </div>
        )}

        <div style={{ marginTop: 16 }}>
          {items.map((item, idx) => (
            <div key={`${item.product_id}-${idx}`} className="mobile-item-card">
              <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
                {item.image_path ? (
                  <img
                    src={`http://127.0.0.1:8000${item.image_path}`}
                    alt="product"
                    style={{ width: 56, height: 56, objectFit: "cover", borderRadius: 12 }}
                  />
                ) : (
                  <div className="mobile-item-placeholder">{item.part_number}</div>
                )}
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 700 }}>{item.part_number}</div>
                  <div>{item.name}</div>
                  <div style={{ color: "#6b7280", fontSize: 13 }}>{t("unitPrice")}: {item.unit_price}</div>
                </div>
              </div>

              <div className="header-row" style={{ marginTop: 10 }}>
                <div className="header-row">
                  <QtyButton onClick={() => changeQty(idx, -1)}>-</QtyButton>
                  <strong>{item.quantity}</strong>
                  <QtyButton onClick={() => changeQty(idx, 1)}>+</QtyButton>
                </div>
                <div className="header-row">
                  <strong>{t("total")}: {Number(item.quantity) * Number(item.unit_price)}</strong>
                  <button type="button" className="secondary-btn" onClick={() => removeItem(idx)}>{t("remove")}</button>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="mobile-footer-bar">
          <strong>{t("total")}: {total}</strong>
          <button className="primary-btn" type="button" onClick={submitSale}>{t("createSale")}</button>
        </div>

        {error && <div className="error-text">{error}</div>}
        {message && <div className="success-text">{message}</div>}
      </div>
    </div>
  );
}
