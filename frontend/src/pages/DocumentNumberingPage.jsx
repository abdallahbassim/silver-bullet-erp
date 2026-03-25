import React, { useEffect, useState } from "react";
import { apiFetch } from "../api";
import DataTable from "../components/DataTable";
import { useTranslation } from "react-i18next";

export default function DocumentNumberingPage() {
  const { t } = useTranslation();
  const [sequences, setSequences] = useState([]);
  const [scope, setScope] = useState({ companies: [], branches: [] });
  const [preview, setPreview] = useState(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    document_type: "invoice",
    prefix: "INV-",
    next_number: "1",
    padding: "4",
    company_id: "",
    branch_id: "",
    reset_rule: "never",
  });

  function loadAll() {
    Promise.all([
      apiFetch("/document-numbering/sequences"),
      apiFetch("/scope/options"),
    ])
      .then(([seq, sc]) => {
        setSequences(seq || []);
        setScope({ companies: sc.companies || [], branches: sc.branches || [] });
      })
      .catch((err) => setError(err.message));
  }

  useEffect(() => { loadAll(); }, []);

  const filteredBranches = form.company_id
    ? (scope.branches || []).filter((b) => String(b.company_id) === String(form.company_id))
    : (scope.branches || []);

  async function saveSequence(e) {
    e.preventDefault();
    try {
      setError(""); setMessage("");
      const res = await apiFetch("/document-numbering/sequences", {
        method: "POST",
        body: JSON.stringify({
          document_type: form.document_type,
          prefix: form.prefix,
          next_number: Number(form.next_number),
          padding: Number(form.padding),
          company_id: form.company_id ? Number(form.company_id) : null,
          branch_id: form.branch_id ? Number(form.branch_id) : null,
          reset_rule: form.reset_rule,
        }),
      });
      setMessage(res.message);
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  }

  async function getPreview() {
    try {
      setError(""); setMessage("");
      const res = await apiFetch("/document-numbering/preview", {
        method: "POST",
        body: JSON.stringify({
          document_type: form.document_type,
          company_id: form.company_id ? Number(form.company_id) : null,
          branch_id: form.branch_id ? Number(form.branch_id) : null,
        }),
      });
      setPreview(res);
    } catch (err) {
      setError(err.message);
    }
  }

  async function consumeNumber() {
    try {
      setError(""); setMessage("");
      const res = await apiFetch("/document-numbering/consume", {
        method: "POST",
        body: JSON.stringify({
          document_type: form.document_type,
          company_id: form.company_id ? Number(form.company_id) : null,
          branch_id: form.branch_id ? Number(form.branch_id) : null,
        }),
      });
      setMessage(`${t("generatedNumber")}: ${res.document_number}`);
      setPreview({ ...(preview || {}), preview: res.next_preview });
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <>
      <div className="grid-two">
        <div className="panel">
          <h3>{t("documentNumbering")}</h3>
          <form className="form-grid" onSubmit={saveSequence}>
            <select value={form.document_type} onChange={(e) => setForm({ ...form, document_type: e.target.value })}>
              <option value="invoice">{t("invoice")}</option>
              <option value="purchase_order">{t("purchaseOrder")}</option>
              <option value="transfer">{t("transfer")}</option>
              <option value="quotation">{t("quotation")}</option>
              <option value="sales_order">{t("salesOrder")}</option>
            </select>
            <input placeholder={t("prefix")} value={form.prefix} onChange={(e) => setForm({ ...form, prefix: e.target.value })} />
            <input placeholder={t("nextNumber")} value={form.next_number} onChange={(e) => setForm({ ...form, next_number: e.target.value })} />
            <input placeholder={t("padding")} value={form.padding} onChange={(e) => setForm({ ...form, padding: e.target.value })} />

            <select value={form.company_id} onChange={(e) => setForm({ ...form, company_id: e.target.value, branch_id: "" })}>
              <option value="">{t("company")}</option>
              {scope.companies.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <select value={form.branch_id} onChange={(e) => setForm({ ...form, branch_id: e.target.value })}>
              <option value="">{t("branch")}</option>
              {filteredBranches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
            <select value={form.reset_rule} onChange={(e) => setForm({ ...form, reset_rule: e.target.value })}>
              <option value="never">{t("never")}</option>
              <option value="yearly">{t("yearly")}</option>
              <option value="monthly">{t("monthly")}</option>
            </select>

            <button className="primary-btn" type="submit">{t("saveSequence")}</button>
            <button className="secondary-btn" type="button" onClick={getPreview}>{t("previewNumber")}</button>
            <button className="secondary-btn" type="button" onClick={consumeNumber}>{t("generateNumber")}</button>
          </form>

          {preview && (
            <div className="table-placeholder" style={{ marginTop: 12 }}>
              <div><b>{t("preview")}:</b> {preview.preview}</div>
              <div><b>{t("resetRule")}:</b> {preview.reset_rule}</div>
              <div><b>{t("nextNumber")}:</b> {preview.next_number}</div>
            </div>
          )}
        </div>

        <div className="panel">
          <h3>{t("savedSequences")}</h3>
          <DataTable
            columns={[
              { key: "document_type", label: t("documentType") },
              { key: "prefix", label: t("prefix") },
              { key: "next_number", label: t("nextNumber") },
              { key: "padding", label: t("padding") },
              { key: "reset_rule", label: t("resetRule") },
              { key: "preview", label: t("preview") },
            ]}
            rows={sequences}
          />
        </div>
      </div>

      {error && <div className="error-text">{error}</div>}
      {message && <div className="success-text">{message}</div>}
    </>
  );
}
