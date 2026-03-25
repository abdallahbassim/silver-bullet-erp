import React, { useEffect, useState } from "react";
import { apiFetch } from "../api";
import DataTable from "../components/DataTable";
import { useTranslation } from "react-i18next";

export default function ProcurementPage() {
  const { t } = useTranslation();
  const [drafts, setDrafts] = useState([]);
  const [comparison, setComparison] = useState([]);
  const [products, setProducts] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [policy, setPolicy] = useState({ product_id: "", reorder_min_qty: "", reorder_target_qty: "", preferred_supplier_id: "" });
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  function loadAll() {
    Promise.all([
      apiFetch("/procurement/draft-purchase-orders"),
      apiFetch("/procurement/supplier-comparison"),
      apiFetch("/products"),
      apiFetch("/suppliers"),
    ])
      .then(([d, c, p, s]) => {
        setDrafts(d.draft_orders || []);
        setComparison(c || []);
        setProducts(p || []);
        setSuppliers(s || []);
      })
      .catch((err) => setError(err.message));
  }

  useEffect(() => {
    loadAll();
  }, []);

  async function savePolicy(e) {
    e.preventDefault();
    try {
      setError(""); setMessage("");
      await apiFetch(`/procurement/apply-reorder-policy/${policy.product_id}`, {
        method: "POST",
        body: JSON.stringify({
          reorder_min_qty: Number(policy.reorder_min_qty),
          reorder_target_qty: Number(policy.reorder_target_qty),
          preferred_supplier_id: policy.preferred_supplier_id ? Number(policy.preferred_supplier_id) : null,
        }),
      });
      setMessage(t("saved"));
      setPolicy({ product_id: "", reorder_min_qty: "", reorder_target_qty: "", preferred_supplier_id: "" });
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <>
      <div className="panel">
        <h3>{t("reorderPolicy")}</h3>
        <form className="form-grid" onSubmit={savePolicy}>
          <select value={policy.product_id} onChange={(e) => setPolicy({ ...policy, product_id: e.target.value })}>
            <option value="">{t("product")}</option>
            {products.map((p) => <option key={p.id} value={p.id}>{p.part_number} - {p.name}</option>)}
          </select>
          <input placeholder={t("reorderMinQty")} value={policy.reorder_min_qty} onChange={(e) => setPolicy({ ...policy, reorder_min_qty: e.target.value })} />
          <input placeholder={t("reorderTargetQty")} value={policy.reorder_target_qty} onChange={(e) => setPolicy({ ...policy, reorder_target_qty: e.target.value })} />
          <select value={policy.preferred_supplier_id} onChange={(e) => setPolicy({ ...policy, preferred_supplier_id: e.target.value })}>
            <option value="">{t("preferredSupplierOptional")}</option>
            {suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
          <button className="primary-btn" type="submit">{t("save")}</button>
        </form>
        {error && <div className="error-text">{error}</div>}
        {message && <div className="success-text">{message}</div>}
      </div>

      <div className="panel">
        <h3>{t("draftPurchaseOrders")}</h3>
        {drafts.map((draft, idx) => (
          <div key={idx} className="search-item" style={{ marginBottom: 14 }}>
            <div className="header-row">
              <b>{t("supplier")}: {draft.supplier_name || draft.supplier_id || "-"}</b>
              <b>{t("estimatedTotalCost")}: {draft.estimated_total_cost}</b>
            </div>
            <div style={{ marginTop: 10 }}>
              <DataTable
                columns={[
                  { key: "part_number", label: t("partNumber") },
                  { key: "name", label: t("name") },
                  { key: "current_stock", label: t("currentStock") },
                  { key: "reorder_min_qty", label: t("reorderMinQty") },
                  { key: "reorder_target_qty", label: t("reorderTargetQty") },
                  { key: "recommended_qty", label: t("recommendedOrderQty") },
                  { key: "estimated_total_cost", label: t("estimatedTotalCost") },
                ]}
                rows={draft.items || []}
              />
            </div>
          </div>
        ))}
      </div>

      <div className="panel">
        <h3>{t("supplierComparison")}</h3>
        <DataTable
          columns={[
            { key: "part_number", label: t("partNumber") },
            { key: "product_name", label: t("name") },
            { key: "supplier_name", label: t("supplier") },
            { key: "estimated_unit_cost", label: t("estimatedUnitCost") },
            { key: "preferred", label: t("preferred") },
          ]}
          rows={comparison}
        />
      </div>
    </>
  );
}
