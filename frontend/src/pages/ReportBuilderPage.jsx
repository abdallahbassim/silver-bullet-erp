import React, { useEffect, useState } from "react";
import { apiFetch, getToken } from "../api";
import DataTable from "../components/DataTable";
import { useTranslation } from "react-i18next";

export default function ReportBuilderPage() {
  const { t } = useTranslation();
  const [templates, setTemplates] = useState([]);
  const [available, setAvailable] = useState([]);
  const [result, setResult] = useState([]);
  const [form, setForm] = useState({
    name: "",
    report_type: "sales",
    columns: [],
    filters_text: "{}",
  });
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  function loadAll(reportType = form.report_type) {
    Promise.all([
      apiFetch("/report-builder/templates"),
      apiFetch(`/report-builder/available-columns/${reportType}`),
    ])
      .then(([tpls, cols]) => {
        setTemplates(tpls || []);
        setAvailable(cols.columns || []);
      })
      .catch((err) => setError(err.message));
  }

  useEffect(() => { loadAll(); }, []);

  function toggleColumn(col) {
    setForm((prev) => ({
      ...prev,
      columns: prev.columns.includes(col)
        ? prev.columns.filter((c) => c !== col)
        : [...prev.columns, col],
    }));
  }

  async function runReport() {
    try {
      setError(""); setMessage("");
      const filters = JSON.parse(form.filters_text || "{}");
      const res = await apiFetch("/report-builder/run", {
        method: "POST",
        body: JSON.stringify({
          report_type: form.report_type,
          columns: form.columns,
          filters,
        }),
      });
      setResult(res.rows || []);
      setMessage(`${t("reportRunSuccess")}: ${res.count}`);
    } catch (err) {
      setError(err.message);
    }
  }

  async function saveTemplate() {
    try {
      setError(""); setMessage("");
      const filters = JSON.parse(form.filters_text || "{}");
      const res = await apiFetch("/report-builder/templates", {
        method: "POST",
        body: JSON.stringify({
          name: form.name || `${form.report_type} template`,
          report_type: form.report_type,
          columns_json: form.columns,
          filters_json: filters,
        }),
      });
      setMessage(res.message);
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  }

  async function exportFile(kind) {
    try {
      setError("");
      const filters = JSON.parse(form.filters_text || "{}");
      const response = await fetch(`http://127.0.0.1:8000/report-builder/export/${kind}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${getToken()}`,
        },
        body: JSON.stringify({
          report_type: form.report_type,
          columns: form.columns,
          filters,
        }),
      });
      if (!response.ok) throw new Error("Export failed");
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${form.report_type}_report.${kind === "xlsx" ? "xlsx" : "csv"}`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err.message);
    }
  }

  function applyTemplate(tpl) {
    setForm({
      name: tpl.name || "",
      report_type: tpl.report_type || "sales",
      columns: tpl.columns_json || [],
      filters_text: JSON.stringify(tpl.filters_json || {}, null, 2),
    });
    loadAll(tpl.report_type);
  }

  return (
    <>
      <div className="grid-two">
        <div className="panel">
          <h3>{t("reportBuilder")}</h3>
          <div className="form-grid">
            <input placeholder={t("templateName")} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            <select value={form.report_type} onChange={(e) => { setForm({ ...form, report_type: e.target.value, columns: [] }); loadAll(e.target.value); }}>
              <option value="sales">{t("sales")}</option>
              <option value="purchases">{t("purchases")}</option>
              <option value="stock">{t("stock")}</option>
            </select>
            <textarea rows="5" placeholder='{"warehouse_id":1}' value={form.filters_text} onChange={(e) => setForm({ ...form, filters_text: e.target.value })} />
          </div>

          <div style={{ marginTop: 12 }}>
            <b>{t("selectColumns")}</b>
            <div className="header-row" style={{ gap: 8, flexWrap: "wrap", marginTop: 8 }}>
              {available.map((col) => (
                <label key={col} className="search-item" style={{ padding: "8px 10px" }}>
                  <input
                    type="checkbox"
                    checked={form.columns.includes(col)}
                    onChange={() => toggleColumn(col)}
                    style={{ marginRight: 6 }}
                  />
                  {col}
                </label>
              ))}
            </div>
          </div>

          <div className="header-row" style={{ marginTop: 16 }}>
            <button className="primary-btn" onClick={runReport}>{t("runReport")}</button>
            <button className="secondary-btn" onClick={saveTemplate}>{t("saveTemplate")}</button>
            <button className="secondary-btn" onClick={() => exportFile("csv")}>{t("exportCsv")}</button>
            <button className="secondary-btn" onClick={() => exportFile("xlsx")}>{t("exportExcel")}</button>
          </div>
        </div>

        <div className="panel">
          <h3>{t("savedTemplates")}</h3>
          <div style={{ display: "grid", gap: 10 }}>
            {templates.map((tpl) => (
              <div key={tpl.id} className="search-item">
                <div className="header-row">
                  <b>{tpl.name}</b>
                  <span>{tpl.report_type}</span>
                </div>
                <div style={{ color: "var(--muted-text)", marginTop: 6 }}>
                  {JSON.stringify(tpl.columns_json || [])}
                </div>
                <div className="header-row" style={{ marginTop: 10 }}>
                  <button className="primary-btn" onClick={() => applyTemplate(tpl)}>{t("applyTemplate")}</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="panel">
        <h3>{t("reportResults")}</h3>
        <DataTable
          columns={(result[0] ? Object.keys(result[0]) : []).map((key) => ({ key, label: key }))}
          rows={result}
        />
      </div>

      {error && <div className="error-text">{error}</div>}
      {message && <div className="success-text">{message}</div>}
    </>
  );
}
