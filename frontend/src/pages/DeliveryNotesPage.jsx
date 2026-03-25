import React, { useEffect, useState } from "react";
import { apiFetch } from "../api";
import DataTable from "../components/DataTable";
import { useTranslation } from "react-i18next";

export default function DeliveryNotesPage() {
  const { t } = useTranslation();
  const [customers, setCustomers] = useState([]);
  const [warehouses, setWarehouses] = useState([]);
  const [products, setProducts] = useState([]);
  const [notes, setNotes] = useState([]);
  const [items, setItems] = useState([]);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [driverMap, setDriverMap] = useState({});
  const [form, setForm] = useState({
    customer_id: "",
    warehouse_id: "",
    sales_order_id: "",
    sale_id: "",
    driver_name: "",
    vehicle_info: "",
    address: "",
    notes: "",
    product_id: "",
    quantity: "",
  });

  function loadAll() {
    Promise.all([
      apiFetch("/customers"),
      apiFetch("/scope/options"),
      apiFetch("/products"),
      apiFetch("/delivery-notes/"),
    ])
      .then(([c, sc, p, dn]) => {
        setCustomers(c || []);
        setWarehouses(sc.warehouses || []);
        setProducts(p || []);
        setNotes(dn || []);
      })
      .catch((err) => setError(err.message));
  }

  useEffect(() => { loadAll(); }, []);

  function addItem() {
    if (!form.product_id || !form.quantity) return;
    setItems([
      ...items,
      { product_id: Number(form.product_id), quantity: Number(form.quantity) }
    ]);
    setForm({ ...form, product_id: "", quantity: "" });
  }

  async function createNote(e) {
    e.preventDefault();
    try {
      setError(""); setMessage("");
      const res = await apiFetch("/delivery-notes/", {
        method: "POST",
        body: JSON.stringify({
          customer_id: Number(form.customer_id),
          warehouse_id: form.warehouse_id ? Number(form.warehouse_id) : null,
          sales_order_id: form.sales_order_id ? Number(form.sales_order_id) : null,
          sale_id: form.sale_id ? Number(form.sale_id) : null,
          driver_name: form.driver_name || null,
          vehicle_info: form.vehicle_info || null,
          address: form.address || null,
          notes: form.notes || null,
          items,
        }),
      });
      setMessage(res.message);
      setItems([]);
      setForm({
        customer_id: "", warehouse_id: "", sales_order_id: "", sale_id: "",
        driver_name: "", vehicle_info: "", address: "", notes: "", product_id: "", quantity: ""
      });
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  }

  async function assignDriver(id) {
    try {
      const map = driverMap[id] || {};
      const res = await apiFetch(`/delivery-notes/${id}/assign-driver`, {
        method: "POST",
        body: JSON.stringify({
          driver_name: map.driver_name || "",
          vehicle_info: map.vehicle_info || "",
        }),
      });
      setMessage(res.message);
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  }

  async function markTransit(id) {
    try {
      const res = await apiFetch(`/delivery-notes/${id}/mark-in-transit`, { method: "POST" });
      setMessage(res.message);
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  }

  async function markDelivered(id) {
    try {
      const res = await apiFetch(`/delivery-notes/${id}/mark-delivered`, { method: "POST" });
      setMessage(res.message);
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <>
      <div className="grid-two">
        <div className="panel">
          <h3>{t("deliveryNotes")}</h3>
          <form className="form-grid" onSubmit={createNote}>
            <select value={form.customer_id} onChange={(e) => setForm({ ...form, customer_id: e.target.value })}>
              <option value="">{t("customer")}</option>
              {customers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <select value={form.warehouse_id} onChange={(e) => setForm({ ...form, warehouse_id: e.target.value })}>
              <option value="">{t("warehouse")}</option>
              {warehouses.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
            </select>
            <input placeholder={t("salesOrderId")} value={form.sales_order_id} onChange={(e) => setForm({ ...form, sales_order_id: e.target.value })} />
            <input placeholder={t("saleId")} value={form.sale_id} onChange={(e) => setForm({ ...form, sale_id: e.target.value })} />
            <input placeholder={t("driverName")} value={form.driver_name} onChange={(e) => setForm({ ...form, driver_name: e.target.value })} />
            <input placeholder={t("vehicleInfo")} value={form.vehicle_info} onChange={(e) => setForm({ ...form, vehicle_info: e.target.value })} />
            <input placeholder={t("address")} value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
            <input placeholder={t("note")} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />

            <select value={form.product_id} onChange={(e) => setForm({ ...form, product_id: e.target.value })}>
              <option value="">{t("product")}</option>
              {products.map((p) => <option key={p.id} value={p.id}>{p.part_number} - {p.name}</option>)}
            </select>
            <input placeholder={t("quantity")} value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} />
            <button className="secondary-btn" type="button" onClick={addItem}>{t("addItem")}</button>
            <button className="primary-btn" type="submit">{t("createDeliveryNote")}</button>
          </form>

          <div style={{ marginTop: 12 }}>
            <DataTable
              columns={[
                { key: "product_id", label: t("product") },
                { key: "quantity", label: t("quantity") },
              ]}
              rows={items}
            />
          </div>
        </div>

        <div className="panel">
          <h3>{t("deliveryActions")}</h3>
          <div style={{ display: "grid", gap: 10 }}>
            {notes.slice(0, 10).map((n) => (
              <div key={n.id} className="search-item">
                <div className="header-row">
                  <b>#{n.id} — {n.status}</b>
                  <span>{n.driver_name || "-"}</span>
                </div>
                <div className="mobile-muted" style={{ marginTop: 6 }}>{n.address || "-"}</div>
                <div className="form-grid" style={{ marginTop: 10 }}>
                  <input
                    placeholder={t("driverName")}
                    value={driverMap[n.id]?.driver_name || ""}
                    onChange={(e) => setDriverMap({ ...driverMap, [n.id]: { ...(driverMap[n.id] || {}), driver_name: e.target.value } })}
                  />
                  <input
                    placeholder={t("vehicleInfo")}
                    value={driverMap[n.id]?.vehicle_info || ""}
                    onChange={(e) => setDriverMap({ ...driverMap, [n.id]: { ...(driverMap[n.id] || {}), vehicle_info: e.target.value } })}
                  />
                  <button className="secondary-btn" type="button" onClick={() => assignDriver(n.id)}>{t("assignDriver")}</button>
                  <button className="secondary-btn" type="button" onClick={() => markTransit(n.id)}>{t("markInTransit")}</button>
                  <button className="primary-btn" type="button" onClick={() => markDelivered(n.id)}>{t("markDelivered")}</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="panel">
        <h3>{t("deliveryList")}</h3>
        <DataTable
          columns={[
            { key: "id", label: "ID" },
            { key: "customer_id", label: t("customer") },
            { key: "warehouse_id", label: t("warehouse") },
            { key: "status", label: t("status") },
            { key: "driver_name", label: t("driverName") },
            { key: "vehicle_info", label: t("vehicleInfo") },
            { key: "address", label: t("address") },
          ]}
          rows={notes}
        />
      </div>

      {error && <div className="error-text">{error}</div>}
      {message && <div className="success-text">{message}</div>}
    </>
  );
}
