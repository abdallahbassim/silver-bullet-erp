import React, { useEffect, useState } from "react";
import { apiFetch } from "../api";
import DataTable from "../components/DataTable";

export default function CashManagementPage() {
  const [scope, setScope] = useState({ companies: [], branches: [] });
  const [accounts, setAccounts] = useState([]);
  const [txs, setTxs] = useState([]);
  const [summary, setSummary] = useState({});
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  const [accountForm, setAccountForm] = useState({
    name: "",
    account_type: "cash",
    company_id: "",
    branch_id: "",
    current_balance: "0",
  });

  const [txForm, setTxForm] = useState({
    cash_account_id: "",
    transaction_type: "receipt",
    amount: "",
    notes: "",
  });

  const [transferForm, setTransferForm] = useState({
    from_account_id: "",
    to_account_id: "",
    amount: "",
    notes: "",
  });

  function load() {
    Promise.all([
      apiFetch("/scope/options"),
      apiFetch("/cash-management/accounts"),
      apiFetch("/cash-management/transactions"),
      apiFetch("/cash-management/summary"),
    ]).then(([sc, a, t, s]) => {
      setScope({ companies: sc.companies || [], branches: sc.branches || [] });
      setAccounts(a || []);
      setTxs(t || []);
      setSummary(s || {});
    }).catch(e => setErr(e.message));
  }

  useEffect(() => { load(); }, []);

  const branches = accountForm.company_id
    ? (scope.branches || []).filter(b => String(b.company_id) === String(accountForm.company_id))
    : (scope.branches || []);

  async function createAccount(e) {
    e.preventDefault();
    try {
      setErr(""); setMsg("");
      const res = await apiFetch("/cash-management/accounts", {
        method: "POST",
        body: JSON.stringify({
          name: accountForm.name,
          account_type: accountForm.account_type,
          company_id: accountForm.company_id ? Number(accountForm.company_id) : null,
          branch_id: accountForm.branch_id ? Number(accountForm.branch_id) : null,
          current_balance: Number(accountForm.current_balance || 0),
        }),
      });
      setMsg(res.message);
      setAccountForm({ name: "", account_type: "cash", company_id: "", branch_id: "", current_balance: "0" });
      load();
    } catch (e) {
      setErr(e.message);
    }
  }

  async function createTx(e) {
    e.preventDefault();
    try {
      setErr(""); setMsg("");
      const res = await apiFetch("/cash-management/transactions", {
        method: "POST",
        body: JSON.stringify({
          cash_account_id: Number(txForm.cash_account_id),
          transaction_type: txForm.transaction_type,
          amount: Number(txForm.amount),
          notes: txForm.notes || null,
        }),
      });
      setMsg(res.message);
      setTxForm({ cash_account_id: "", transaction_type: "receipt", amount: "", notes: "" });
      load();
    } catch (e) {
      setErr(e.message);
    }
  }

  async function transfer(e) {
    e.preventDefault();
    try {
      setErr(""); setMsg("");
      const res = await apiFetch("/cash-management/transfer", {
        method: "POST",
        body: JSON.stringify({
          from_account_id: Number(transferForm.from_account_id),
          to_account_id: Number(transferForm.to_account_id),
          amount: Number(transferForm.amount),
          notes: transferForm.notes || null,
        }),
      });
      setMsg(res.message);
      setTransferForm({ from_account_id: "", to_account_id: "", amount: "", notes: "" });
      load();
    } catch (e) {
      setErr(e.message);
    }
  }

  return (
    <>
      <div className="kpi-grid">
        <div className="kpi-card"><div>Accounts</div><strong>{summary.accounts_count || 0}</strong></div>
        <div className="kpi-card"><div>Total Balance</div><strong>{summary.total_balance || 0}</strong></div>
        <div className="kpi-card"><div>Receipts</div><strong>{summary.receipts_total || 0}</strong></div>
        <div className="kpi-card"><div>Payments</div><strong>{summary.payments_total || 0}</strong></div>
      </div>

      <div className="grid-two">
        <div className="panel">
          <h3>Cash / Bank Accounts</h3>
          <form className="form-grid" onSubmit={createAccount}>
            <input placeholder="Account name" value={accountForm.name} onChange={e => setAccountForm({ ...accountForm, name: e.target.value })} />
            <select value={accountForm.account_type} onChange={e => setAccountForm({ ...accountForm, account_type: e.target.value })}>
              <option value="cash">Cash</option>
              <option value="bank">Bank</option>
            </select>
            <select value={accountForm.company_id} onChange={e => setAccountForm({ ...accountForm, company_id: e.target.value, branch_id: "" })}>
              <option value="">Company</option>
              {scope.companies.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <select value={accountForm.branch_id} onChange={e => setAccountForm({ ...accountForm, branch_id: e.target.value })}>
              <option value="">Branch</option>
              {branches.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
            <input placeholder="Opening balance" value={accountForm.current_balance} onChange={e => setAccountForm({ ...accountForm, current_balance: e.target.value })} />
            <button type="submit" className="primary-btn">Create Account</button>
          </form>
        </div>

        <div className="panel">
          <h3>Receipts / Payments</h3>
          <form className="form-grid" onSubmit={createTx}>
            <select value={txForm.cash_account_id} onChange={e => setTxForm({ ...txForm, cash_account_id: e.target.value })}>
              <option value="">Account</option>
              {accounts.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
            </select>
            <select value={txForm.transaction_type} onChange={e => setTxForm({ ...txForm, transaction_type: e.target.value })}>
              <option value="receipt">Receipt</option>
              <option value="payment">Payment</option>
            </select>
            <input placeholder="Amount" value={txForm.amount} onChange={e => setTxForm({ ...txForm, amount: e.target.value })} />
            <input placeholder="Notes" value={txForm.notes} onChange={e => setTxForm({ ...txForm, notes: e.target.value })} />
            <button type="submit" className="primary-btn">Create Transaction</button>
          </form>

          <h3 style={{ marginTop: 20 }}>Transfer Between Accounts</h3>
          <form className="form-grid" onSubmit={transfer}>
            <select value={transferForm.from_account_id} onChange={e => setTransferForm({ ...transferForm, from_account_id: e.target.value })}>
              <option value="">From Account</option>
              {accounts.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
            </select>
            <select value={transferForm.to_account_id} onChange={e => setTransferForm({ ...transferForm, to_account_id: e.target.value })}>
              <option value="">To Account</option>
              {accounts.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
            </select>
            <input placeholder="Amount" value={transferForm.amount} onChange={e => setTransferForm({ ...transferForm, amount: e.target.value })} />
            <input placeholder="Notes" value={transferForm.notes} onChange={e => setTransferForm({ ...transferForm, notes: e.target.value })} />
            <button type="submit" className="secondary-btn">Transfer</button>
          </form>
        </div>
      </div>

      <div className="panel">
        <h3>Account List</h3>
        <DataTable
          columns={[
            { key: "id", label: "ID" },
            { key: "name", label: "Name" },
            { key: "account_type", label: "Type" },
            { key: "current_balance", label: "Balance" },
            { key: "company_id", label: "Company" },
            { key: "branch_id", label: "Branch" },
          ]}
          rows={accounts}
        />
      </div>

      <div className="panel">
        <h3>Transaction List</h3>
        <DataTable
          columns={[
            { key: "id", label: "ID" },
            { key: "cash_account_id", label: "Account" },
            { key: "transaction_type", label: "Type" },
            { key: "amount", label: "Amount" },
            { key: "notes", label: "Notes" },
          ]}
          rows={txs}
        />
      </div>

      {err && <div className="error-text">{err}</div>}
      {msg && <div className="success-text">{msg}</div>}
    </>
  );
}
