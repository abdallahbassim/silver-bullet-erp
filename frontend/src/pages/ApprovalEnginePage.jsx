import React, { useEffect, useState } from "react";
import { apiFetch } from "../api";
import DataTable from "../components/DataTable";
import { useTranslation } from "react-i18next";

export default function ApprovalEnginePage() {
  const { t } = useTranslation();
  const [rows, setRows] = useState([]);
  const [inbox, setInbox] = useState([]);
  const [form, setForm] = useState({
    approval_type: "purchase",
    reference_type: "",
    reference_id: "",
    title: "",
    notes: "",
    level_required: "1",
  });
  const [decisionNotes, setDecisionNotes] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  function loadAll() {
    Promise.all([
      apiFetch("/approval-engine/"),
      apiFetch("/approval-engine/inbox"),
    ])
      .then(([allRows, inboxRows]) => {
        setRows(allRows || []);
        setInbox(inboxRows || []);
      })
      .catch((err) => setError(err.message));
  }

  useEffect(() => { loadAll(); }, []);

  async function createRequest(e) {
    e.preventDefault();
    try {
      setError(""); setMessage("");
      const res = await apiFetch("/approval-engine/", {
        method: "POST",
        body: JSON.stringify({
          approval_type: form.approval_type,
          reference_type: form.reference_type || null,
          reference_id: form.reference_id ? Number(form.reference_id) : null,
          title: form.title || null,
          notes: form.notes || null,
          level_required: Number(form.level_required || 1),
        }),
      });
      setMessage(res.message);
      setForm({
        approval_type: "purchase",
        reference_type: "",
        reference_id: "",
        title: "",
        notes: "",
        level_required: "1",
      });
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  }

  async function approve(id) {
    try {
      setError(""); setMessage("");
      const res = await apiFetch(`/approval-engine/${id}/approve`, {
        method: "POST",
        body: JSON.stringify({ notes: decisionNotes || null }),
      });
      setMessage(res.message);
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  }

  async function reject(id) {
    try {
      setError(""); setMessage("");
      const res = await apiFetch(`/approval-engine/${id}/reject`, {
        method: "POST",
        body: JSON.stringify({ notes: decisionNotes || null }),
      });
      setMessage(res.message);
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <>
      <div className="grid-two">
        <div className="panel">
          <h3>{t("approvalEngine")}</h3>
          <form className="form-grid" onSubmit={createRequest}>
            <select value={form.approval_type} onChange={(e) => setForm({ ...form, approval_type: e.target.value })}>
              <option value="purchase">{t("purchase")}</option>
              <option value="transfer">{t("transfer")}</option>
              <option value="expense">{t("expense")}</option>
              <option value="discount">{t("discount")}</option>
            </select>
            <input placeholder={t("referenceType")} value={form.reference_type} onChange={(e) => setForm({ ...form, reference_type: e.target.value })} />
            <input placeholder={t("referenceId")} value={form.reference_id} onChange={(e) => setForm({ ...form, reference_id: e.target.value })} />
            <input placeholder={t("title")} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            <input placeholder={t("note")} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
            <input placeholder={t("levelsRequired")} value={form.level_required} onChange={(e) => setForm({ ...form, level_required: e.target.value })} />
            <button className="primary-btn" type="submit">{t("createApprovalRequest")}</button>
          </form>
        </div>

        <div className="panel">
          <h3>{t("approvalInbox")}</h3>
          <input
            placeholder={t("decisionNotes")}
            value={decisionNotes}
            onChange={(e) => setDecisionNotes(e.target.value)}
            style={{ marginBottom: 12 }}
          />
          <div style={{ display: "grid", gap: 10 }}>
            {inbox.map((row) => (
              <div key={row.id} className="search-item">
                <div className="header-row">
                  <b>#{row.id} — {row.approval_type}</b>
                  <span>{row.current_level}/{row.level_required}</span>
                </div>
                <div style={{ color: "var(--muted-text)", marginTop: 6 }}>{row.title || "-"}</div>
                <div style={{ color: "var(--muted-text)", marginTop: 6 }}>{row.notes || "-"}</div>
                <div className="header-row" style={{ marginTop: 10 }}>
                  <button className="primary-btn" onClick={() => approve(row.id)}>{t("approve")}</button>
                  <button className="secondary-btn" onClick={() => reject(row.id)}>{t("reject")}</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="panel">
        <h3>{t("approvalRequests")}</h3>
        <DataTable
          columns={[
            { key: "id", label: "ID" },
            { key: "approval_type", label: t("type") },
            { key: "status", label: t("status") },
            { key: "current_level", label: t("currentLevel") },
            { key: "level_required", label: t("levelsRequired") },
            { key: "title", label: t("title") },
          ]}
          rows={rows}
        />
      </div>

      {error && <div className="error-text">{error}</div>}
      {message && <div className="success-text">{message}</div>}
    </>
  );
}
