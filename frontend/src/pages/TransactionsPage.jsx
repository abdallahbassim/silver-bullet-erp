import React, { useEffect, useMemo, useState } from "react";
import { apiFetch } from "../api";
import DataTable from "../components/DataTable";
import BarcodeScannerComponent from "react-qr-barcode-scanner";

export default function TransactionsPage({
  title,
  endpoint,
  type,
  t,
}) {
  const [master, setMaster] = useState([]);
  const [warehouses, setWarehouses] = useState([]);
  const [products, setProducts] = useState([]);
  const [rows, setRows] = useState([]);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [header, setHeader] = useState({
    party_id: "",
    warehouse_id: "",
    paid_amount: "",
  });
  const [items, setItems] = useState([
    { product_id: "", quantity: "", unit_price: "" }
  ]);
  const [scanCode, setScanCode] = useState("");
  const [showScanner, setShowScanner] = useState(false);
  const [lastScan, setLastScan] = useState("");
  const [stockPreview, setStockPreview] = useState([]);

  const partyEndpoint = type === "sale" ? "/customers" : "/suppliers";
  const partyLabel = type === "sale" ? t("customer") : t("supplier");
  const partyKey = type === "sale" ? "customer_id" : "supplier_id";

  function loadAll() {
    Promise.all([
      apiFetch(partyEndpoint),
      apiFetch("/warehouses"),
      apiFetch("/products"),
      apiFetch(endpoint),
    ])
      .then(([partyData, warehousesData, productsData, txData]) => {
        setMaster(partyData);
        setWarehouses(warehousesData);
        setProducts(productsData);
        setRows(txData);
      })
      .catch((err) => setError(err.message));
  }

  useEffect(() => {
    loadAll();
  }, [endpoint, partyEndpoint]);

  async function loadStockPreview(productId) {
    try {
      const data = await apiFetch(`/dashboard/product-stock/${productId}`);
      setStockPreview(data);
    } catch {
      setStockPreview([]);
    }
  }

  function updateItem(index, key, value) {
    const copy = [...items];
    copy[index] = { ...copy[index], [key]: value };
    setItems(copy);
    if (key === "product_id" && value) {
      loadStockPreview(Number(value));
    }
  }

  function addRow() {
    setItems([...items, { product_id: "", quantity: "", unit_price: "" }]);
  }

  function removeRow(index) {
    if (items.length === 1) return;
    setItems(items.filter((_, i) => i !== index));
  }

  function addProductToItems(product) {
    const defaultPrice = type === "sale"
      ? (product.sale_price ?? "")
      : (product.purchase_price ?? "");

    const existingIndex = items.findIndex((item) => Number(item.product_id) === Number(product.id));
    if (existingIndex >= 0) {
      const copy = [...items];
      const currentQty = Number(copy[existingIndex].quantity || 0);
      copy[existingIndex].quantity = String(currentQty + 1);
      if (!copy[existingIndex].unit_price && defaultPrice !== "") {
        copy[existingIndex].unit_price = String(defaultPrice);
      }
      setItems(copy);
    } else {
      setItems([
        ...items,
        {
          product_id: String(product.id),
          quantity: "1",
          unit_price: defaultPrice === "" ? "" : String(defaultPrice),
        },
      ]);
    }
    loadStockPreview(product.id);
    setMessage(`${t("addedByScan")}: ${product.part_number} - ${product.name}`);
  }

  async function lookupAndAddByCode(code) {
    try {
      setError("");
      setLastScan(code);
      const product = await apiFetch(`/products/by-code/${encodeURIComponent(code)}`);
      addProductToItems(product);
    } catch (err) {
      setError(err.message);
    }
  }

  async function manualScanSubmit(e) {
    e.preventDefault();
    if (!scanCode.trim()) return;
    await lookupAndAddByCode(scanCode.trim());
    setScanCode("");
  }

  const total = useMemo(() => {
    return items.reduce((sum, item) => {
      const q = Number(item.quantity || 0);
      const p = Number(item.unit_price || 0);
      return sum + q * p;
    }, 0);
  }, [items]);

  async function submit(e) {
    e.preventDefault();
    try {
      setError("");
      setMessage("");
      await apiFetch(`${endpoint}/`, {
        method: "POST",
        body: JSON.stringify({
          [partyKey]: Number(header.party_id),
          warehouse_id: Number(header.warehouse_id),
          paid_amount: Number(header.paid_amount || 0),
          items: items
            .filter((item) => item.product_id && item.quantity && item.unit_price)
            .map((item) => ({
              product_id: Number(item.product_id),
              quantity: Number(item.quantity),
              unit_price: Number(item.unit_price),
            })),
        }),
      });
      setMessage(t("saved"));
      setHeader({ party_id: "", warehouse_id: "", paid_amount: "" });
      setItems([{ product_id: "", quantity: "", unit_price: "" }]);
      setLastScan("");
      setStockPreview([]);
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  }

  const columns = [
    { key: "id", label: "ID" },
    { key: partyKey, label: partyLabel },
    { key: "warehouse_id", label: t("warehouse") },
    { key: "total_amount", label: t("total") },
    { key: "paid_amount", label: t("paid") },
    { key: "payment_status", label: t("status") },
    { key: "created_at", label: t("date") },
  ];

  return (
    <>
      <div className="panel">
        <h3>{title}</h3>
        <form onSubmit={submit}>
          <div className="form-grid">
            <select value={header.party_id} onChange={(e) => setHeader({ ...header, party_id: e.target.value })}>
              <option value="">{partyLabel}</option>
              {master.map((item) => (
                <option key={item.id} value={item.id}>{item.name}</option>
              ))}
            </select>

            <select value={header.warehouse_id} onChange={(e) => setHeader({ ...header, warehouse_id: e.target.value })}>
              <option value="">{t("warehouse")}</option>
              {warehouses.map((item) => (
                <option key={item.id} value={item.id}>{item.name}</option>
              ))}
            </select>

            <input
              placeholder={t("paid")}
              value={header.paid_amount}
              onChange={(e) => setHeader({ ...header, paid_amount: e.target.value })}
            />
          </div>

          <div className="panel" style={{ marginTop: 16 }}>
            <div className="header-row">
              <strong>{t("items")}</strong>
              <button type="button" className="secondary-btn" onClick={() => setShowScanner(!showScanner)}>
                {showScanner ? t("hideScanner") : t("openScanner")}
              </button>
            </div>

            <div className="header-row" style={{ marginTop: 12 }}>
              <form className="header-row" onSubmit={manualScanSubmit} style={{ flex: 1 }}>
                <input
                  style={{ flex: 1 }}
                  placeholder={t("scanOrEnterCode")}
                  value={scanCode}
                  onChange={(e) => setScanCode(e.target.value)}
                />
                <button type="submit" className="secondary-btn">{t("addByCode")}</button>
              </form>
            </div>

            {lastScan && (
              <div style={{ marginTop: 8, color: "#6b7280" }}>
                {t("lastScannedCode")}: {lastScan}
              </div>
            )}

            {showScanner && (
              <div style={{ maxWidth: 520, marginTop: 12 }}>
                <BarcodeScannerComponent
                  width={500}
                  height={280}
                  onUpdate={(err, res) => {
                    if (res?.text && res.text !== lastScan) {
                      lookupAndAddByCode(res.text);
                    }
                  }}
                />
              </div>
            )}

            {stockPreview.length > 0 && (
              <div className="search-item" style={{ marginTop: 12 }}>
                <strong>{t("stockPreview")}</strong>
                {stockPreview.map((row, idx) => (
                  <div key={idx} style={{ color: "#6b7280", fontSize: 13, marginTop: 4 }}>
                    {row.warehouse_name}: {row.quantity}
                  </div>
                ))}
              </div>
            )}

            {items.map((item, index) => (
              <div className="form-grid" key={index} style={{ marginTop: 12 }}>
                <select value={item.product_id} onChange={(e) => updateItem(index, "product_id", e.target.value)}>
                  <option value="">{t("product")}</option>
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>{p.part_number} - {p.name}</option>
                  ))}
                </select>
                <input placeholder={t("quantity")} value={item.quantity} onChange={(e) => updateItem(index, "quantity", e.target.value)} />
                <input placeholder={t("unitPrice")} value={item.unit_price} onChange={(e) => updateItem(index, "unit_price", e.target.value)} />
                <button type="button" className="secondary-btn" onClick={() => removeRow(index)}>{t("remove")}</button>
              </div>
            ))}
            <div className="header-row" style={{ marginTop: 12 }}>
              <button type="button" className="secondary-btn" onClick={addRow}>{t("addItem")}</button>
              <strong>{t("total")}: {total}</strong>
            </div>
          </div>

          <button className="primary-btn" style={{ marginTop: 16 }} type="submit">{t("save")}</button>
        </form>
        {error && <div className="error-text">{error}</div>}
        {message && <div className="success-text">{message}</div>}
      </div>

      <div className="panel">
        <DataTable columns={columns} rows={rows} />
      </div>
    </>
  );
}
