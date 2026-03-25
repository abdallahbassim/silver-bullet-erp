import React, { useEffect, useState } from "react";
import { apiFetch } from "../api";
import DataTable from "../components/DataTable";
import { useTranslation } from "react-i18next";

export default function PayrollPage() {
  const { t } = useTranslation();
  const [employees, setEmployees] = useState([]);
  const [rows, setRows] = useState([]);
  const [form, setForm] = useState({ employee_id: "", payroll_month: "", bonus: "", deduction: "" });
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  function loadAll() {
    Promise.all([apiFetch("/employees"), apiFetch("/payroll")])
      .then(([e, p]) => { setEmployees(e); setRows(p); })
      .catch((err) => setError(err.message));
  }

  useEffect(() => {
    loadAll();
  }, []);

  async function submit(e) {
    e.preventDefault();
    try {
      setError(""); setMessage("");
      await apiFetch("/payroll", {
        method: "POST",
        body: JSON.stringify({
          employee_id: Number(form.employee_id),
          payroll_month: form.payroll_month,
          bonus: Number(form.bonus || 0),
          deduction: Number(form.deduction || 0),
        }),
      });
      setMessage(t("saved"));
      setForm({ employee_id: "", payroll_month: "", bonus: "", deduction: "" });
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <>
      <div className="panel">
        <h3>{t("payroll")}</h3>
        <form className="form-grid" onSubmit={submit}>
          <select value={form.employee_id} onChange={(e) => setForm({ ...form, employee_id: e.target.value })}>
            <option value="">{t("employee")}</option>
            {employees.map((e) => <option key={e.id} value={e.id}>{e.full_name}</option>)}
          </select>
          <input placeholder={t("payrollMonth")} value={form.payroll_month} onChange={(e) => setForm({ ...form, payroll_month: e.target.value })} />
          <input placeholder={t("bonus")} value={form.bonus} onChange={(e) => setForm({ ...form, bonus: e.target.value })} />
          <input placeholder={t("deduction")} value={form.deduction} onChange={(e) => setForm({ ...form, deduction: e.target.value })} />
          <button className="primary-btn" type="submit">{t("save")}</button>
        </form>
        {error && <div className="error-text">{error}</div>}
        {message && <div className="success-text">{message}</div>}
      </div>
      <div className="panel">
        <DataTable
          columns={[
            { key: "id", label: "ID" },
            { key: "employee_id", label: t("employee") },
            { key: "payroll_month", label: t("payrollMonth") },
            { key: "base_salary", label: t("baseSalary") },
            { key: "bonus", label: t("bonus") },
            { key: "deduction", label: t("deduction") },
            { key: "net_salary", label: t("netSalary") },
          ]}
          rows={rows}
        />
      </div>
    </>
  );
}
