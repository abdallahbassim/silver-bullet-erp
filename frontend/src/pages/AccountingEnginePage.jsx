import React, { useEffect, useState } from "react";
import { apiFetch } from "../api";
import DataTable from "../components/DataTable";
import { useTranslation } from "react-i18next";

export default function AccountingEnginePage() {
  const { t } = useTranslation();
  const [accounts, setAccounts] = useState([]);
  const [entries, setEntries] = useState([]);
  const [ledger, setLedger] = useState([]);
  const [trial, setTrial] = useState(null);
  const [sales, setSales] = useState([]);
  const [purchases, setPurchases] = useState([]);
  const [form, setForm] = useState({ code: "", name: "", account_type: "asset" });
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  function loadAll() {
    Promise.all([
      apiFetch("/accounting-engine/accounts"),
      apiFetch("/accounting-engine/journal-entries"),
      apiFetch("/accounting-engine/ledger"),
      apiFetch("/accounting-engine/trial-balance"),
      apiFetch("/sales/"),
      apiFetch("/purchases/"),
    ])
      .then(([a, e, l, tb, s, p]) => {
        setAccounts(a || []);
        setEntries(e || []);
        setLedger(l || []);
        setTrial(tb || null);
        setSales(s || []);
        setPurchases(p || []);
      })
      .catch((err) => setError(err.message));
  }

  useEffect(() => { loadAll(); }, []);

  async function createAccount(e) {
    e.preventDefault();
    try {
      setError(""); setMessage("");
      const res = await apiFetch("/accounting-engine/accounts", {
        method: "POST",
        body: JSON.stringify(form),
      });
      setMessage(res.message);
      setForm({ code: "", name: "", account_type: "asset" });
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  }

  async function postSale(id) {
    const res = await apiFetch(`/accounting-engine/post-sale/${id}`, { method: "POST" });
    setMessage(res.message);
    loadAll();
  }

  async function postPurchase(id) {
    const res = await apiFetch(`/accounting-engine/post-purchase/${id}`, { method: "POST" });
    setMessage(res.message);
    loadAll();
  }

  return (
    <>
      <div className="grid-two">
        <div className="panel">
          <h3>{t("accountingEngine")}</h3>
          <form className="form-grid" onSubmit={createAccount}>
            <input placeholder={t("code")} value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} />
            <input placeholder={t("name")} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            <select value={form.account_type} onChange={(e) => setForm({ ...form, account_type: e.target.value })}>
              <option value="asset">{t("asset")}</option>
              <option value="liability">{t("liability")}</option>
              <option value="equity">{t("equity")}</option>
              <option value="revenue">{t("revenue")}</option>
              <option value="expense">{t("expense")}</option>
            </select>
            <button className="primary-btn" type="submit">{t("createAccount")}</button>
          </form>

          <div style={{ marginTop: 12 }}>
            <DataTable
              columns={[
                { key: "code", label: t("code") },
                { key: "name", label: t("name") },
                { key: "account_type", label: t("type") },
              ]}
              rows={accounts}
            />
          </div>
        </div>

        <div className="panel">
          <h3>{t("trialBalance")}</h3>
          <DataTable
            columns={[
              { key: "code", label: t("code") },
              { key: "name", label: t("name") },
              { key: "debit", label: t("debit") },
              { key: "credit", label: t("credit") },
              { key: "balance", label: t("balance") },
            ]}
            rows={trial?.rows || []}
          />
          {trial && (
            <div className="table-placeholder" style={{ marginTop: 12 }}>
              <div><b>{t("totalDebit")}:</b> {trial.total_debit}</div>
              <div><b>{t("totalCredit")}:</b> {trial.total_credit}</div>
              <div><b>{t("balanced")}:</b> {String(trial.balanced)}</div>
            </div>
          )}
        </div>
      </div>

      <div className="grid-two">
        <div className="panel">
          <h3>{t("postSalesPurchases")}</h3>
          <div className="table-placeholder">
            {sales.slice(0, 5).map((s) => (
              <div key={`sale-${s.id}`} className="header-row" style={{ marginBottom: 8 }}>
                <span>Sale #{s.id}</span>
                <button className="secondary-btn" onClick={() => postSale(s.id)}>{t("postSale")}</button>
              </div>
            ))}
            {purchases.slice(0, 5).map((p) => (
              <div key={`purchase-${p.id}`} className="header-row" style={{ marginBottom: 8 }}>
                <span>Purchase #{p.id}</span>
                <button className="secondary-btn" onClick={() => postPurchase(p.id)}>{t("postPurchase")}</button>
              </div>
            ))}
          </div>
        </div>

        <div className="panel">
          <h3>{t("ledger")}</h3>
          <DataTable
            columns={[
              { key: "account_code", label: t("code") },
              { key: "account_name", label: t("name") },
              { key: "debit", label: t("debit") },
              { key: "credit", label: t("credit") },
              { key: "note", label: t("note") },
            ]}
            rows={ledger}
          />
        </div>
      </div>

      <div className="panel">
        <h3>{t("journalEntries")}</h3>
        <DataTable
          columns={[
            { key: "id", label: "ID" },
            { key: "reference_type", label: t("referenceType") },
            { key: "reference_id", label: t("referenceId") },
            { key: "description", label: t("description") },
          ]}
          rows={entries}
        />
      </div>

      {error && <div className="error-text">{error}</div>}
      {message && <div className="success-text">{message}</div>}
    </>
  );
}
