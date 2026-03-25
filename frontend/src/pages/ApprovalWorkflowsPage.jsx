import React, { useEffect, useState } from "react";
import { apiFetch } from "../api";
import DataTable from "../components/DataTable";
import { useTranslation } from "react-i18next";

export default function ApprovalWorkflowsPage() {
  const { t } = useTranslation();
  const [rules, setRules] = useState([]);
  const [preview, setPreview] = useState(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    workflow_type: "purchase",
    name: "",
    min_amount: "0",
    max_amount: "",
    required_levels: "1",
    allowed_role: "",
    is_active: true,
    notes: "",
  });
  const [previewForm, setPreviewForm] = useState({
    workflow_type: "purchase",
    amount: "0",
    title: "",
    notes: "",
    reference_type: "",
    reference_id: "",
  });

  function loadAll() {
    apiFetch("/approval-workflows/rules")
      .then(setRules)
      .catch((err) => setError(err.message));
  }

  useEffect(() => { loadAll(); }, []);

  async function saveRule(e) {
    e.preventDefault();
    try {
      setError(""); setMessage("");
      const res = await apiFetch("/approval-workflows/rules", {
        method: "POST",
        body: JSON.stringify({
          workflow_type: form.workflow_type,
          name: form.name,
          min_amount: Number(form.min_amount || 0),
          max_amount: form.max_amount === "" ? null : Number(form.max_amount),
          required_levels: Number(form.required_levels || 1),
          allowed_role: form.allowed_role || null,
          is_active: !!form.is_active,
          notes: form.notes || null,
        }),
      });
      setMessage(res.message);
      setForm({
        workflow_type: "purchase",
        name: "",
        min_amount: "0",
        max_amount: "",
        required_levels: "1",
        allowed_role: "",
        is_active: true,
        notes: "",
      });
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  }

  async function previewRule() {
    try {
      setError(""); setMessage("");
      const res = await apiFetch("/approval-workflows/preview", {
        method: "POST",
        body: JSON.stringify({
          workflow_type: previewForm.workflow_type,
          amount: Number(previewForm.amount || 0),
        }),
      });
      setPreview(res);
    } catch (err) {
      setError(err.message);
    }
  }

  async function createRequest() {
    try {
      setError(""); setMessage("");
      const res = await apiFetch("/approval-workflows/create-request", {
        method: "POST",
        body: JSON.stringify({
          workflow_type: previewForm.workflow_type,
          amount: Number(previewForm.amount || 0),
          title: previewForm.title || null,
          notes: previewForm.notes || null,
          reference_type: previewForm.reference_type || null,
          reference_id: previewForm.reference_id ? Number(previewForm.reference_id) : null,
        }),
      });
      setMessage(`${res.message} #${res.approval_request_id}`);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <>
      <div className="grid-two">
        <div className="panel">
          <h3>{t("approvalWorkflows")}</h3>
          <form className="form-grid" onSubmit={saveRule}>
            <select value={form.workflow_type} onChange={(e) => setForm({ ...form, workflow_type: e.target.value })}>
              <option value="purchase">{t("purchase")}</option>
              <option value="transfer">{t("transfer")}</option>
              <option value="expense">{t("expense")}</option>
              <option value="discount">{t("discount")}</option>
              <option value="stock_adjustment">{t("stockAdjustment")}</option>
            </select>
            <input placeholder={t("name")} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            <input placeholder={t("minAmount")} value={form.min_amount} onChange={(e) => setForm({ ...form, min_amount: e.target.value })} />
            <input placeholder={t("maxAmount")} value={form.max_amount} onChange={(e) => setForm({ ...form, max_amount: e.target.value })} />
            <input placeholder={t("levelsRequired")} value={form.required_levels} onChange={(e) => setForm({ ...form, required_levels: e.target.value })} />
            <input placeholder={t("allowedRole")} value={form.allowed_role} onChange={(e) => setForm({ ...form, allowed_role: e.target.value })} />
            <input placeholder={t("note")} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
            <label className="search-item" style={{ padding: "8px 10px" }}>
              <input type="checkbox" checked={!!form.is_active} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} style={{ marginRight: 8 }} />
              {t("active")}
            </label>
            <button className="primary-btn" type="submit">{t("saveWorkflowRule")}</button>
          </form>
        </div>

        <div className="panel">
          <h3>{t("workflowPreview")}</h3>
          <div className="form-grid">
            <select value={previewForm.workflow_type} onChange={(e) => setPreviewForm({ ...previewForm, workflow_type: e.target.value })}>
              <option value="purchase">{t("purchase")}</option>
              <option value="transfer">{t("transfer")}</option>
              <option value="expense">{t("expense")}</option>
              <option value="discount">{t("discount")}</option>
              <option value="stock_adjustment">{t("stockAdjustment")}</option>
            </select>
            <input placeholder={t("amount")} value={previewForm.amount} onChange={(e) => setPreviewForm({ ...previewForm, amount: e.target.value })} />
            <input placeholder={t("title")} value={previewForm.title} onChange={(e) => setPreviewForm({ ...previewForm, title: e.target.value })} />
            <input placeholder={t("note")} value={previewForm.notes} onChange={(e) => setPreviewForm({ ...previewForm, notes: e.target.value })} />
            <input placeholder={t("referenceType")} value={previewForm.reference_type} onChange={(e) => setPreviewForm({ ...previewForm, reference_type: e.target.value })} />
            <input placeholder={t("referenceId")} value={previewForm.reference_id} onChange={(e) => setPreviewForm({ ...previewForm, reference_id: e.target.value })} />
            <button className="secondary-btn" onClick={previewRule}>{t("previewWorkflow")}</button>
            <button className="primary-btn" onClick={createRequest}>{t("createApprovalRequest")}</button>
          </div>

          {preview && (
            <div className="table-placeholder" style={{ marginTop: 12 }}>
              <div><b>{t("matched")}:</b> {String(preview.matched)}</div>
              <div><b>{t("levelsRequired")}:</b> {preview.required_levels}</div>
              <div><b>{t("allowedRole")}:</b> {preview.allowed_role || "-"}</div>
              <div><b>{t("message")}:</b> {preview.message}</div>
            </div>
          )}
        </div>
      </div>

      <div className="panel">
        <h3>{t("workflowRules")}</h3>
        <DataTable
          columns={[
            { key: "workflow_type", label: t("type") },
            { key: "name", label: t("name") },
            { key: "min_amount", label: t("minAmount") },
            { key: "max_amount", label: t("maxAmount") },
            { key: "required_levels", label: t("levelsRequired") },
            { key: "allowed_role", label: t("allowedRole") },
            { key: "is_active", label: t("active") },
          ]}
          rows={rules}
        />
      </div>

      {error && <div className="error-text">{error}</div>}
      {message && <div className="success-text">{message}</div>}
    </>
  );
}
