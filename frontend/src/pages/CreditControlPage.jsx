import React, { useEffect, useState } from "react";
import { apiFetch } from "../api";
import DataTable from "../components/DataTable";
import { useTranslation } from "react-i18next";

export default function CreditControlPage() {
  const { t } = useTranslation();
  const [customers, setCustomers] = useState([]);
  const [form, setForm] = useState({ customer_id: "", credit_limit: "", requested_total: "", notes: "" });
  const [result, setResult] = useState(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  function loadAll() {
    apiFetch("/credit-control/customers")
      .then(setCustomers)
      .catch((err) => setError(err.message));
  }

  useEffect(() => {
    loadAll();
  }, []);

  async function saveLimit() {
    try {
      setError(""); setMessage("");
      const res = await apiFetch(`/credit-control/customers/${Number(form.customer_id)}/set-limit`, {
        method: "POST",
        body: JSON.stringify({ credit_limit: Number(form.credit_limit) }),
      });
      setMessage(res.message);
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  }

  async function validateCredit() {
    try {
      setError(""); setMessage("");
      const res = await apiFetch("/credit-control/validate", {
        method: "POST",
        body: JSON.stringify({
          customer_id: Number(form.customer_id),
          requested_total: Number(form.requested_total),
          notes: form.notes || null,
        }),
      });
      setResult(res);
    } catch (err) {
      setError(err.message);
    }
  }

  async function overrideCredit() {
    try {
      setError(""); setMessage("");
      const res = await apiFetch("/credit-control/override", {
        method: "POST",
        body: JSON.stringify({
          customer_id: Number(form.customer_id),
          requested_total: Number(form.requested_total),
          notes: form.notes || null,
        }),
      });
      setResult(res);
      setMessage(res.message);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <>
      <div className="grid-two">
        <div className="panel">
          <h3>{t("creditControl")}</h3>
          <div className="form-grid">
            <select value={form.customer_id} onChange={(e) => setForm({ ...form, customer_id: e.target.value })}>
              <option value="">{t("customer")}</option>
              {customers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <input placeholder={t("creditLimit")} value={form.credit_limit} onChange={(e) => setForm({ ...form, credit_limit: e.target.value })} />
            <button className="primary-btn" onClick={saveLimit}>{t("saveCreditLimit")}</button>

            <input placeholder={t("requestedTotal")} value={form.requested_total} onChange={(e) => setForm({ ...form, requested_total: e.target.value })} />
            <input placeholder={t("note")} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
            <button className="secondary-btn" onClick={validateCredit}>{t("validateCredit")}</button>
            <button className="primary-btn" onClick={overrideCredit}>{t("overrideCredit")}</button>
          </div>

          {result && (
            <div className="table-placeholder" style={{ marginTop: 12 }}>
              <div><b>{t("allowed")}:</b> {String(result.allowed)}</div>
              <div><b>{t("currentBalance")}:</b> {result.current_balance}</div>
              <div><b>{t("creditLimit")}:</b> {result.credit_limit}</div>
              <div><b>{t("requestedTotal")}:</b> {result.requested_total}</div>
              <div><b>{t("wouldBeBalance")}:</b> {result.would_be_balance}</div>
              <div><b>{t("message")}:</b> {result.message}</div>
            </div>
          )}
        </div>

        <div className="panel">
          <h3>{t("customerCreditLimits")}</h3>
          <DataTable
            columns={[
              { key: "name", label: t("customer") },
              { key: "balance", label: t("currentBalance") },
              { key: "credit_limit", label: t("creditLimit") },
            ]}
            rows={customers}
          />
        </div>
      </div>

      {error && <div className="error-text">{error}</div>}
      {message && <div className="success-text">{message}</div>}
    </>
  );
}
