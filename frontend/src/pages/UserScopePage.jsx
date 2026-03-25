import React, { useEffect, useState } from "react";
import { apiFetch } from "../api";
import DataTable from "../components/DataTable";
import { useTranslation } from "react-i18next";

export default function UserScopePage() {
  const { t } = useTranslation();
  const [options, setOptions] = useState({ users: [], companies: [], branches: [], warehouses: [] });
  const [assignments, setAssignments] = useState([]);
  const [myScope, setMyScope] = useState(null);
  const [form, setForm] = useState({
    user_id: "",
    company_id: "",
    branch_id: "",
    warehouse_id: "",
    can_approve_transfers: false,
    can_manage_scope: false,
  });
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  function loadAll() {
    Promise.all([
      apiFetch("/user-scope/options"),
      apiFetch("/user-scope/assignments"),
      apiFetch("/user-scope/my-scope"),
    ])
      .then(([o, a, m]) => {
        setOptions(o || { users: [], companies: [], branches: [], warehouses: [] });
        setAssignments(a || []);
        setMyScope(m || null);
      })
      .catch((err) => setError(err.message));
  }

  useEffect(() => {
    loadAll();
  }, []);

  async function saveAssignment(e) {
    e.preventDefault();
    try {
      setError(""); setMessage("");
      await apiFetch("/user-scope/assign", {
        method: "POST",
        body: JSON.stringify({
          user_id: Number(form.user_id),
          company_id: form.company_id ? Number(form.company_id) : null,
          branch_id: form.branch_id ? Number(form.branch_id) : null,
          warehouse_id: form.warehouse_id ? Number(form.warehouse_id) : null,
          can_approve_transfers: !!form.can_approve_transfers,
          can_manage_scope: !!form.can_manage_scope,
        }),
      });
      setMessage(t("saved"));
      setForm({
        user_id: "",
        company_id: "",
        branch_id: "",
        warehouse_id: "",
        can_approve_transfers: false,
        can_manage_scope: false,
      });
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  }

  const filteredBranches = form.company_id
    ? (options.branches || []).filter((b) => String(b.company_id) === String(form.company_id))
    : (options.branches || []);

  const filteredWarehouses = form.branch_id
    ? (options.warehouses || []).filter((w) => String(w.branch_id) === String(form.branch_id))
    : form.company_id
      ? (options.warehouses || []).filter((w) => String(w.company_id) === String(form.company_id))
      : (options.warehouses || []);

  return (
    <>
      <div className="grid-two">
        <div className="panel">
          <h3>{t("userScopeAssignments")}</h3>
          <form className="form-grid" onSubmit={saveAssignment}>
            <select value={form.user_id} onChange={(e) => setForm({ ...form, user_id: e.target.value })}>
              <option value="">{t("user")}</option>
              {(options.users || []).map((u) => <option key={u.id} value={u.id}>{u.username || u.full_name}</option>)}
            </select>
            <select value={form.company_id} onChange={(e) => setForm({ ...form, company_id: e.target.value, branch_id: "", warehouse_id: "" })}>
              <option value="">{t("company")}</option>
              {(options.companies || []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <select value={form.branch_id} onChange={(e) => setForm({ ...form, branch_id: e.target.value, warehouse_id: "" })}>
              <option value="">{t("branch")}</option>
              {filteredBranches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
            <select value={form.warehouse_id} onChange={(e) => setForm({ ...form, warehouse_id: e.target.value })}>
              <option value="">{t("warehouse")}</option>
              {filteredWarehouses.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
            </select>
            <label><input type="checkbox" checked={form.can_approve_transfers} onChange={(e) => setForm({ ...form, can_approve_transfers: e.target.checked })} /> {t("canApproveTransfer")}</label>
            <label><input type="checkbox" checked={form.can_manage_scope} onChange={(e) => setForm({ ...form, can_manage_scope: e.target.checked })} /> {t("canManageScope")}</label>
            <button className="primary-btn" type="submit">{t("save")}</button>
          </form>
          {error && <div className="error-text">{error}</div>}
          {message && <div className="success-text">{message}</div>}
        </div>

        <div className="panel">
          <h3>{t("myScope")}</h3>
          {myScope && (
            <div className="table-placeholder">
              <div><b>{t("role")}:</b> {myScope.role}</div>
              <div><b>{t("company")}:</b> {String(myScope.company_id)}</div>
              <div><b>{t("branch")}:</b> {String(myScope.branch_id)}</div>
              <div><b>{t("warehouse")}:</b> {String(myScope.warehouse_id)}</div>
              <div><b>{t("canApproveTransfer")}:</b> {String(myScope.can_approve_transfers)}</div>
              <div><b>{t("canManageScope")}:</b> {String(myScope.can_manage_scope)}</div>
            </div>
          )}
        </div>
      </div>

      <div className="panel">
        <DataTable
          columns={[
            { key: "user_id", label: t("user") },
            { key: "company_id", label: t("company") },
            { key: "branch_id", label: t("branch") },
            { key: "warehouse_id", label: t("warehouse") },
            { key: "can_approve_transfers", label: t("canApproveTransfer") },
            { key: "can_manage_scope", label: t("canManageScope") },
          ]}
          rows={assignments || []}
        />
      </div>
    </>
  );
}
