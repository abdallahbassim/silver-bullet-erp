import React, { useEffect, useState } from "react";
import { apiFetch } from "../api";
import DataTable from "../components/DataTable";
import { useTranslation } from "react-i18next";

export default function TransferControlPage() {
  const { t } = useTranslation();
  const [products, setProducts] = useState([]);
  const [warehouses, setWarehouses] = useState([]);
  const [history, setHistory] = useState([]);
  const [requests, setRequests] = useState([]);
  const [form, setForm] = useState({ product_id: "", from_warehouse_id: "", to_warehouse_id: "", quantity: "", note: "" });
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  function loadAll() {
    Promise.all([
      apiFetch("/products"),
      apiFetch("/stock-transfer/warehouses"),
      apiFetch("/stock-transfer/history"),
      apiFetch("/stock-transfer/requests"),
    ])
      .then(([p, w, h, r]) => {
        setProducts(p || []);
        setWarehouses(w || []);
        setHistory(h || []);
        setRequests(r || []);
      })
      .catch((err) => setError(err.message));
  }

  useEffect(() => {
    loadAll();
  }, []);

  async function createRequest(e) {
    e.preventDefault();
    try {
      setError(""); setMessage("");
      await apiFetch("/stock-transfer/request", {
        method: "POST",
        body: JSON.stringify({
          product_id: Number(form.product_id),
          from_warehouse_id: Number(form.from_warehouse_id),
          to_warehouse_id: Number(form.to_warehouse_id),
          quantity: Number(form.quantity),
          note: form.note || null,
        }),
      });
      setMessage(t("transferRequestCreated"));
      setForm({ product_id: "", from_warehouse_id: "", to_warehouse_id: "", quantity: "", note: "" });
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  }

  async function updateStatus(id, status) {
    try {
      setError(""); setMessage("");
      await apiFetch(`/stock-transfer/requests/${id}/status`, {
        method: "POST",
        body: JSON.stringify({ status }),
      });
      setMessage(status === "approved" ? t("transferApprovedExecuted") : t("saved"));
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <>
      <div className="panel">
        <h3>{t("transferApproval")}</h3>
        <p style={{ color: "var(--muted-text)" }}>{t("transferApprovalHelp")}</p>
        <form className="form-grid" onSubmit={createRequest}>
          <select value={form.product_id} onChange={(e) => setForm({ ...form, product_id: e.target.value })}>
            <option value="">{t("product")}</option>
            {products.map((p) => <option key={p.id} value={p.id}>{p.part_number} - {p.name}</option>)}
          </select>
          <select value={form.from_warehouse_id} onChange={(e) => setForm({ ...form, from_warehouse_id: e.target.value })}>
            <option value="">{t("fromWarehouse")}</option>
            {warehouses.map((w) => <option key={w.id} value={w.id}>{w.name}{w.branch_name ? ` - ${w.branch_name}` : ""}</option>)}
          </select>
          <select value={form.to_warehouse_id} onChange={(e) => setForm({ ...form, to_warehouse_id: e.target.value })}>
            <option value="">{t("toWarehouse")}</option>
            {warehouses.map((w) => <option key={w.id} value={w.id}>{w.name}{w.branch_name ? ` - ${w.branch_name}` : ""}</option>)}
          </select>
          <input placeholder={t("quantity")} value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} />
          <input placeholder={t("note")} value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} />
          <button className="primary-btn" type="submit">{t("createTransferRequest")}</button>
        </form>
        {error && <div className="error-text">{error}</div>}
        {message && <div className="success-text">{message}</div>}
      </div>

      <div className="grid-two">
        <div className="panel">
          <h3>{t("transferRequests")}</h3>
          <DataTable
            columns={[
              { key: "id", label: "ID" },
              { key: "product_id", label: t("product") },
              { key: "from_warehouse_id", label: t("fromWarehouse") },
              { key: "to_warehouse_id", label: t("toWarehouse") },
              { key: "quantity", label: t("quantity") },
              { key: "status", label: t("status") },
            ]}
            rows={requests}
          />
          <div className="header-row" style={{ marginTop: 12, flexWrap: "wrap" }}>
            {requests.slice(0, 6).map((row) => (
              <div key={row.id} className="search-item">
                <div><b>#{row.id}</b> - {row.status}</div>
                <div className="header-row" style={{ marginTop: 8 }}>
                  <button className="secondary-btn" onClick={() => updateStatus(row.id, "approved")}>{t("approve")}</button>
                  <button className="secondary-btn" onClick={() => updateStatus(row.id, "rejected")}>{t("reject")}</button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="panel">
          <h3>{t("transferHistory")}</h3>
          <DataTable
            columns={[
              { key: "created_at", label: t("date") },
              { key: "product_name", label: t("product") },
              { key: "warehouse_name", label: t("warehouse") },
              { key: "movement_type", label: t("movementType") },
              { key: "quantity", label: t("quantity") },
            ]}
            rows={history}
          />
        </div>
      </div>
    </>
  );
}
