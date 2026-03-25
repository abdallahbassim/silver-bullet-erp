import React, { useEffect, useState } from "react";
import { apiFetch } from "../api";
import DataTable from "../components/DataTable";

export default function TreasuryPage() {
  const [scope, setScope] = useState({ companies: [], branches: [] });
  const [accounts, setAccounts] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [summary, setSummary] = useState({});
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  const [accountForm, setAccountForm] = useState({
    account_code: "",
    account_name: "",
    account_type: "cashbox",
    currency_code: "EGP",
    opening_balance: "",
    company_id: "",
    branch_id: "",
    notes: "",
  });

  const [txForm, setTxForm] = useState({
    transaction_code: "",
    transaction_type: "cash_in",
    from_account_id: "",
    to_account_id: "",
    amount: "",
    reference_type: "",
    reference_id: "",
    description: "",
  });

  function load() {
    Promise.all([
      apiFetch("/scope/options"),
      apiFetch("/treasury/accounts"),
      apiFetch("/treasury/transactions"),
      apiFetch("/treasury/summary"),
    ]).then(([sc, a, t, s]) => {
      setScope({ companies: sc.companies || [], branches: sc.branches || [] });
      setAccounts(a || []);
      setTransactions(t || []);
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
      const res = await apiFetch("/treasury/accounts", {
        method: "POST",
        body: JSON.stringify({
          account_code: accountForm.account_code,
          account_name: accountForm.account_name,
          account_type: accountForm.account_type,
          currency_code: accountForm.currency_code,
          opening_balance: Number(accountForm.opening_balance || 0),
          company_id: accountForm.company_id ? Number(accountForm.company_id) : null,
          branch_id: accountForm.branch_id ? Number(accountForm.branch_id) : null,
          notes: accountForm.notes || null,
        }),
      });
      setMsg(res.message);
      setAccountForm({
        account_code: "", account_name: "", account_type: "cashbox", currency_code: "EGP",
        opening_balance: "", company_id: "", branch_id: "", notes: "",
      });
      load();
    } catch (e) {
      setErr(e.message);
    }
  }

  async function createTransaction(e) {
    e.preventDefault();
    try {
      setErr(""); setMsg("");
      const res = await apiFetch("/treasury/transactions", {
        method: "POST",
        body: JSON.stringify({
          transaction_code: txForm.transaction_code,
          transaction_type: txForm.transaction_type,
          from_account_id: txForm.from_account_id ? Number(txForm.from_account_id) : null,
          to_account_id: txForm.to_account_id ? Number(txForm.to_account_id) : null,
          amount: Number(txForm.amount || 0),
          reference_type: txForm.reference_type || null,
          reference_id: txForm.reference_id ? Number(txForm.reference_id) : null,
          description: txForm.description || null,
        }),
      });
      setMsg(res.message);
      setTxForm({
        transaction_code: "", transaction_type: "cash_in", from_account_id: "",
        to_account_id: "", amount: "", reference_type: "", reference_id: "", description: "",
      });
      load();
    } catch (e) {
      setErr(e.message);
    }
  }

  return (
    <>
      <div className="kpi-grid">
        <div className="kpi-card"><div>Total Balance</div><strong>{summary.total_balance || 0}</strong></div>
        <div className="kpi-card"><div>Cash In</div><strong>{summary.cash_in_total || 0}</strong></div>
        <div className="kpi-card"><div>Cash Out</div><strong>{summary.cash_out_total || 0}</strong></div>
        <div className="kpi-card"><div>Transfers</div><strong>{summary.transfer_total || 0}</strong></div>
      </div>

      <div className="grid-two">
        <div className="panel">
          <h3>Treasury Accounts</h3>
          <form className="form-grid" onSubmit={createAccount}>
            <input placeholder="Account code" value={accountForm.account_code} onChange={e => setAccountForm({ ...accountForm, account_code: e.target.value })} />
            <input placeholder="Account name" value={accountForm.account_name} onChange={e => setAccountForm({ ...accountForm, account_name: e.target.value })} />
            <select value={accountForm.account_type} onChange={e => setAccountForm({ ...accountForm, account_type: e.target.value })}>
              <option value="cashbox">Cashbox</option>
              <option value="bank">Bank</option>
            </select>
            <input placeholder="Currency" value={accountForm.currency_code} onChange={e => setAccountForm({ ...accountForm, currency_code: e.target.value })} />
            <input placeholder="Opening balance" value={accountForm.opening_balance} onChange={e => setAccountForm({ ...accountForm, opening_balance: e.target.value })} />
            <select value={accountForm.company_id} onChange={e => setAccountForm({ ...accountForm, company_id: e.target.value, branch_id: "" })}>
              <option value="">Company</option>
              {scope.companies.map(x => <option key={x.id} value={x.id}>{x.name}</option>)}
            </select>
            <select value={accountForm.branch_id} onChange={e => setAccountForm({ ...accountForm, branch_id: e.target.value })}>
              <option value="">Branch</option>
              {branches.map(x => <option key={x.id} value={x.id}>{x.name}</option>)}
            </select>
            <input placeholder="Notes" value={accountForm.notes} onChange={e => setAccountForm({ ...accountForm, notes: e.target.value })} />
            <button className="primary-btn" type="submit">Create Account</button>
          </form>
        </div>

        <div className="panel">
          <h3>Treasury Transactions</h3>
          <form className="form-grid" onSubmit={createTransaction}>
            <input placeholder="Transaction code" value={txForm.transaction_code} onChange={e => setTxForm({ ...txForm, transaction_code: e.target.value })} />
            <select value={txForm.transaction_type} onChange={e => setTxForm({ ...txForm, transaction_type: e.target.value })}>
              <option value="cash_in">Cash In</option>
              <option value="cash_out">Cash Out</option>
              <option value="transfer">Transfer</option>
            </select>
            <select value={txForm.from_account_id} onChange={e => setTxForm({ ...txForm, from_account_id: e.target.value })}>
              <option value="">From account</option>
              {accounts.map(x => <option key={x.id} value={x.id}>{x.account_code} - {x.account_name}</option>)}
            </select>
            <select value={txForm.to_account_id} onChange={e => setTxForm({ ...txForm, to_account_id: e.target.value })}>
              <option value="">To account</option>
              {accounts.map(x => <option key={x.id} value={x.id}>{x.account_code} - {x.account_name}</option>)}
            </select>
            <input placeholder="Amount" value={txForm.amount} onChange={e => setTxForm({ ...txForm, amount: e.target.value })} />
            <input placeholder="Reference type" value={txForm.reference_type} onChange={e => setTxForm({ ...txForm, reference_type: e.target.value })} />
            <input placeholder="Reference ID" value={txForm.reference_id} onChange={e => setTxForm({ ...txForm, reference_id: e.target.value })} />
            <input placeholder="Description" value={txForm.description} onChange={e => setTxForm({ ...txForm, description: e.target.value })} />
            <button className="primary-btn" type="submit">Create Transaction</button>
          </form>
        </div>
      </div>

      <div className="panel">
        <h3>Accounts</h3>
        <DataTable
          columns={[
            { key: "account_code", label: "Code" },
            { key: "account_name", label: "Name" },
            { key: "account_type", label: "Type" },
            { key: "currency_code", label: "Currency" },
            { key: "current_balance", label: "Balance" },
          ]}
          rows={accounts}
        />
      </div>

      <div className="panel">
        <h3>Transactions</h3>
        <DataTable
          columns={[
            { key: "transaction_code", label: "Code" },
            { key: "transaction_type", label: "Type" },
            { key: "from_account_id", label: "From" },
            { key: "to_account_id", label: "To" },
            { key: "amount", label: "Amount" },
            { key: "created_at", label: "Created" },
          ]}
          rows={transactions}
        />
      </div>

      {err && <div className="error-text">{err}</div>}
      {msg && <div className="success-text">{msg}</div>}
    </>
  );
}
