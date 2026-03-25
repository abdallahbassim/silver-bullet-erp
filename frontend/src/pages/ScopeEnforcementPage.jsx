import React, { useEffect, useState } from "react";
import { apiFetch } from "../api";
import DataTable from "../components/DataTable";
import { useTranslation } from "react-i18next";

export default function ScopeEnforcementPage() {
  const { t } = useTranslation();
  const [warehouses, setWarehouses] = useState([]);
  const [access, setAccess] = useState(null);
  const [form, setForm] = useState({ warehouse_id: "", mode: "sale" });
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([
      apiFetch("/scope/options"),
      apiFetch("/scope-enforcement/my-access"),
    ])
      .then(([scope, accessData]) => {
        setWarehouses(scope.warehouses || []);
        setAccess(accessData);
      })
      .catch((err) => setError(err.message));
  }, []);

  async function validate() {
    try {
      setError("");
      setResult(null);
      const path =
        form.mode === "sale"
          ? "/scope-enforcement/validate-sale"
          : form.mode === "purchase"
            ? "/scope-enforcement/validate-purchase"
            : "/scope-enforcement/validate-stock-adjustment";

      const data = await apiFetch(path, {
        method: "POST",
        body: JSON.stringify({ warehouse_id: Number(form.warehouse_id) }),
      });
      setResult(data);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <>
      {error && <div className="error-text">{error}</div>}

      <div className="grid-two">
        <div className="panel">
          <h3>{t("scopeAccessCheck")}</h3>
          {access && (
            <div className="table-placeholder">
              <div><b>{t("role")}:</b> {access.role}</div>
              <div><b>{t("company")}:</b> {String(access.scope.company_id)}</div>
              <div><b>{t("branch")}:</b> {String(access.scope.branch_id)}</div>
              <div><b>{t("warehouse")}:</b> {String(access.scope.warehouse_id)}</div>
            </div>
          )}
          <div style={{ marginTop: 12 }}>
            <DataTable
              columns={[
                { key: "warehouse_id", label: "ID" },
                { key: "warehouse_name", label: t("warehouse") },
                { key: "company_id", label: t("company") },
                { key: "branch_id", label: t("branch") },
              ]}
              rows={access?.accessible_warehouses || []}
            />
          </div>
        </div>

        <div className="panel">
          <h3>{t("validateCreateEditAction")}</h3>
          <div className="form-grid">
            <select value={form.mode} onChange={(e) => setForm({ ...form, mode: e.target.value })}>
              <option value="sale">{t("sales")}</option>
              <option value="purchase">{t("purchases")}</option>
              <option value="stock">{t("stock")}</option>
            </select>
            <select value={form.warehouse_id} onChange={(e) => setForm({ ...form, warehouse_id: e.target.value })}>
              <option value="">{t("warehouse")}</option>
              {warehouses.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
            </select>
            <button className="primary-btn" onClick={validate}>{t("validate")}</button>
          </div>

          {result && (
            <div className="table-placeholder" style={{ marginTop: 12 }}>
              <div><b>{t("allowed")}:</b> {String(result.allowed)}</div>
              <div><b>{t("message")}:</b> {result.message}</div>
              {result.warning ? <div><b>{t("warning")}:</b> {result.warning}</div> : null}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
