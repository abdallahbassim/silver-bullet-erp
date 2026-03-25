import React, { useEffect, useState } from "react";
import { apiFetch } from "../api";
import DataTable from "../components/DataTable";
import { useTranslation } from "react-i18next";

export default function PermissionsPage() {
  const { t } = useTranslation();
  const [check, setCheck] = useState(null);
  const [users, setUsers] = useState([]);
  const [scope, setScope] = useState({ companies: [], branches: [], warehouses: [] });
  const [form, setForm] = useState({ company_id: "", branch_id: "", warehouse_id: "" });
  const [validation, setValidation] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([
      apiFetch("/permissions/transfer-approval-check"),
      apiFetch("/permissions/scope-users"),
      apiFetch("/permissions/scope-options"),
    ])
      .then(([c, u, s]) => {
        setCheck(c);
        setUsers(u || []);
        setScope(s || { companies: [], branches: [], warehouses: [] });
      })
      .catch((err) => setError(err.message));
  }, []);

  async function validateScope() {
    try {
      setError("");
      const data = await apiFetch("/permissions/validate-transfer-approval", {
        method: "POST",
        body: JSON.stringify({
          company_id: form.company_id ? Number(form.company_id) : null,
          branch_id: form.branch_id ? Number(form.branch_id) : null,
          warehouse_id: form.warehouse_id ? Number(form.warehouse_id) : null,
        }),
      });
      setValidation(data);
    } catch (err) {
      setError(err.message);
    }
  }

  const filteredBranches = form.company_id
    ? (scope.branches || []).filter((b) => String(b.company_id) === String(form.company_id))
    : (scope.branches || []);

  const filteredWarehouses = form.branch_id
    ? (scope.warehouses || []).filter((w) => String(w.branch_id) === String(form.branch_id))
    : form.company_id
      ? (scope.warehouses || []).filter((w) => String(w.company_id) === String(form.company_id))
      : (scope.warehouses || []);

  return (
    <>
      {error && <div className="error-text">{error}</div>}

      <div className="grid-two">
        <div className="panel">
          <h3>{t("approvalPermissions")}</h3>
          {check && (
            <div className="table-placeholder">
              <div><b>{t("username")}:</b> {check.username}</div>
              <div><b>{t("role")}:</b> {check.role}</div>
              <div><b>{t("canApproveTransfer")}:</b> {String(check.can_approve_transfer)}</div>
            </div>
          )}
        </div>

        <div className="panel">
          <h3>{t("scopeValidation")}</h3>
          <div className="form-grid">
            <select value={form.company_id} onChange={(e) => setForm({ company_id: e.target.value, branch_id: "", warehouse_id: "" })}>
              <option value="">{t("company")}</option>
              {(scope.companies || []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <select value={form.branch_id} onChange={(e) => setForm({ ...form, branch_id: e.target.value, warehouse_id: "" })}>
              <option value="">{t("branch")}</option>
              {filteredBranches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
            <select value={form.warehouse_id} onChange={(e) => setForm({ ...form, warehouse_id: e.target.value })}>
              <option value="">{t("warehouse")}</option>
              {filteredWarehouses.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
            </select>
            <button className="primary-btn" onClick={validateScope}>{t("validate")}</button>
          </div>
          {validation && (
            <div className="table-placeholder" style={{ marginTop: 12 }}>
              <div><b>{t("allowed")}:</b> {String(validation.allowed)}</div>
              <div><b>{t("note")}:</b> {validation.note}</div>
            </div>
          )}
        </div>
      </div>

      <div className="panel">
        <h3>{t("users")}</h3>
        <DataTable
          columns={[
            { key: "id", label: "ID" },
            { key: "username", label: t("username") },
            { key: "full_name", label: t("name") },
            { key: "role", label: t("role") },
          ]}
          rows={users}
        />
      </div>
    </>
  );
}
