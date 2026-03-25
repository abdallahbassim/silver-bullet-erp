import React, { useEffect, useState } from "react";
import { apiFetch } from "../api";
import DataTable from "../components/DataTable";
import { useTranslation } from "react-i18next";

export default function WarehouseAssignmentPage() {
  const { t } = useTranslation();
  const [options, setOptions] = useState({ companies: [], branches: [], warehouses: [] });
  const [form, setForm] = useState({ warehouse_id: "", company_id: "", branch_id: "" });
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  function loadAll() {
    apiFetch("/warehouse-assignment/options")
      .then(setOptions)
      .catch((err) => setError(err.message));
  }

  useEffect(() => {
    loadAll();
  }, []);

  async function submit(e) {
    e.preventDefault();
    try {
      setError(""); setMessage("");
      await apiFetch(`/warehouse-assignment/assign/${form.warehouse_id}`, {
        method: "POST",
        body: JSON.stringify({
          company_id: form.company_id ? Number(form.company_id) : null,
          branch_id: form.branch_id ? Number(form.branch_id) : null,
        }),
      });
      setMessage(t("saved"));
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  }

  const filteredBranches = form.company_id
    ? options.branches.filter((b) => String(b.company_id) === String(form.company_id))
    : options.branches;

  return (
    <>
      <div className="panel">
        <h3>{t("warehouseAssignment")}</h3>
        <form className="form-grid" onSubmit={submit}>
          <select value={form.warehouse_id} onChange={(e) => setForm({ ...form, warehouse_id: e.target.value })}>
            <option value="">{t("warehouse")}</option>
            {options.warehouses.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
          </select>

          <select value={form.company_id} onChange={(e) => setForm({ ...form, company_id: e.target.value, branch_id: "" })}>
            <option value="">{t("company")}</option>
            {options.companies.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>

          <select value={form.branch_id} onChange={(e) => setForm({ ...form, branch_id: e.target.value })}>
            <option value="">{t("branch")}</option>
            {filteredBranches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
          </select>

          <button className="primary-btn" type="submit">{t("save")}</button>
        </form>
        {error && <div className="error-text">{error}</div>}
        {message && <div className="success-text">{message}</div>}
      </div>

      <div className="panel">
        <DataTable
          columns={[
            { key: "name", label: t("warehouse") },
            { key: "location", label: t("location") },
            { key: "company_id", label: t("company") },
            { key: "branch_id", label: t("branch") },
          ]}
          rows={options.warehouses || []}
        />
      </div>
    </>
  );
}
