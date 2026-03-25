import React, { useEffect, useState } from "react";
import { apiFetch } from "../api";

export default function AccountingPage() {
  const [accounts, setAccounts] = useState([]);
  const [tb, setTb] = useState({});
  const [journals, setJournals] = useState([]);
  const [msg, setMsg] = useState("");
  const [saleId, setSaleId] = useState("");
  const [purchaseId, setPurchaseId] = useState("");
  const [treasuryId, setTreasuryId] = useState("");

  function load() {
    apiFetch("/accounting/accounts").then(setAccounts);
    apiFetch("/accounting/trial-balance").then(setTb);
    apiFetch("/accounting/journals").then(setJournals);
  }

  useEffect(() => {
    load();
  }, []);

  async function seedDefaults() {
    const r = await apiFetch("/accounting/seed-default-accounts", { method: "POST" });
    setMsg(`Default accounts seeded: ${r.created_accounts}`);
    load();
  }

  async function postSale() {
    if (!saleId) return;
    const r = await apiFetch(`/accounting/post/sale/${saleId}`, { method: "POST" });
    setMsg(r.message);
    load();
  }

  async function postPurchase() {
    if (!purchaseId) return;
    const r = await apiFetch(`/accounting/post/purchase/${purchaseId}`, { method: "POST" });
    setMsg(r.message);
    load();
  }

  async function postTreasury() {
    if (!treasuryId) return;
    const r = await apiFetch(`/accounting/post/treasury/${treasuryId}`, { method: "POST" });
    setMsg(r.message);
    load();
  }

  return (
    <div>
      <h2>Accounting</h2>

      <div style={{ marginBottom: 16 }}>
        <button onClick={seedDefaults}>Seed Default Accounts</button>
      </div>

      <div className="panel">
        <h3>Auto Posting</h3>
        <div style={{ display: "grid", gap: 8, maxWidth: 420 }}>
          <div>
            <input value={saleId} onChange={e => setSaleId(e.target.value)} placeholder="Sale ID" />
            <button onClick={postSale}>Post Sale</button>
          </div>
          <div>
            <input value={purchaseId} onChange={e => setPurchaseId(e.target.value)} placeholder="Purchase ID" />
            <button onClick={postPurchase}>Post Purchase</button>
          </div>
          <div>
            <input value={treasuryId} onChange={e => setTreasuryId(e.target.value)} placeholder="Treasury Transaction ID" />
            <button onClick={postTreasury}>Post Treasury</button>
          </div>
        </div>
      </div>

      {msg && <div style={{ margin: "12px 0" }}>{msg}</div>}

      <h3>Accounts</h3>
      {accounts.map(a => (
        <div key={a.id}>{a.code} - {a.name} ({a.type})</div>
      ))}

      <h3>Trial Balance</h3>
      {Object.keys(tb).map(k => (
        <div key={k}>Acc {k}: D {tb[k].debit} / C {tb[k].credit}</div>
      ))}

      <h3>Journal Entries</h3>
      {journals.map(j => (
        <div key={j.id} style={{ marginBottom: 12 }}>
          <b>{j.description}</b>
          {j.lines.map((l, idx) => (
            <div key={idx}>Account {l.account_id}: D {l.debit} / C {l.credit}</div>
          ))}
        </div>
      ))}
    </div>
  );
}
