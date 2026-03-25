import React, { useEffect, useState } from "react";
import { apiFetch } from "../api";
import DataTable from "../components/DataTable";
import { useTranslation } from "react-i18next";

export default function PaymentsPage({ type }) {
  const { t } = useTranslation();
  const [parties, setParties] = useState([]);
  const [docs, setDocs] = useState([]);
  const [rows, setRows] = useState([]);
  const [form, setForm] = useState({ party_id: "", doc_id: "", amount: "", note: "" });
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const isCustomer = type === "customer";
  const partyEndpoint = isCustomer ? "/customers" : "/suppliers";
  const txEndpoint = isCustomer ? "/sales" : "/purchases";
  const payEndpoint = isCustomer ? "/finance/customer-payments" : "/finance/supplier-payments";
  const partyLabel = isCustomer ? t("customer") : t("supplier");
  const idField = isCustomer ? "customer_id" : "supplier_id";
  const docField = isCustomer ? "sale_id" : "purchase_id";

  function loadAll() {
    Promise.all([apiFetch(partyEndpoint), apiFetch(payEndpoint), apiFetch(txEndpoint)])
      .then(([p, r, d]) => { setParties(p); setRows(r); setDocs(d); })
      .catch((err) => setError(err.message));
  }

  useEffect(() => { loadAll(); }, [type]);

  const filteredDocs = docs.filter((d) => String(d[idField]) === String(form.party_id));

  async function submit(e) {
    e.preventDefault();
    try {
      setError(""); setMessage("");
      const payload = {
        [idField]: Number(form.party_id),
        amount: Number(form.amount),
        note: form.note || null,
      };
      if (form.doc_id) payload[docField] = Number(form.doc_id);

      await apiFetch(payEndpoint, {
        method: "POST",
        body: JSON.stringify(payload),
      });
      setMessage(t("saved"));
      setForm({ party_id: "", doc_id: "", amount: "", note: "" });
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <>
      <div className="panel">
        <h3>{isCustomer ? t("customerPayments") : t("supplierPayments")}</h3>
        <form className="form-grid" onSubmit={submit}>
          <select value={form.party_id} onChange={(e) => setForm({ ...form, party_id: e.target.value, doc_id: "" })}>
            <option value="">{partyLabel}</option>
            {parties.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
          <select value={form.doc_id} onChange={(e) => setForm({ ...form, doc_id: e.target.value })}>
            <option value="">{t("allocateToInvoiceOptional")}</option>
            {filteredDocs.map((d) => <option key={d.id} value={d.id}>#{d.id} - {d.payment_status} - {d.total_amount}</option>)}
          </select>
          <input placeholder={t("amount")} value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
          <input placeholder={t("note")} value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} />
          <button className="primary-btn" type="submit">{t("save")}</button>
        </form>
        {error && <div className="error-text">{error}</div>}
        {message && <div className="success-text">{message}</div>}
      </div>
      <div className="panel">
        <DataTable
          columns={[
            { key: idField, label: partyLabel },
            { key: docField, label: t("invoiceId") },
            { key: "amount", label: t("amount") },
            { key: "note", label: t("note") },
            { key: "created_at", label: t("date") },
          ]}
          rows={rows}
        />
      </div>
    </>
  );
}
