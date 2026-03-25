import React, { useEffect, useState } from "react";
import { apiFetch } from "../api";
import { useTranslation } from "react-i18next";

export default function IntegrationsPage() {
  const { t } = useTranslation();
  const [status, setStatus] = useState(null);
  const [scheduler, setScheduler] = useState(null);
  const [templates, setTemplates] = useState(null);
  const [validation, setValidation] = useState(null);
  const [moduleName, setModuleName] = useState("products");
  const [error, setError] = useState("");

  async function load() {
    try {
      setError("");
      const [s, sch, tpl, val] = await Promise.all([
        apiFetch("/integrations/status"),
        apiFetch("/integrations/backup-scheduler"),
        apiFetch("/integrations/notifications/templates"),
        apiFetch(`/integrations/excel-validation-help?module=${moduleName}`),
      ]);
      setStatus(s);
      setScheduler(sch);
      setTemplates(tpl);
      setValidation(val);
    } catch (err) {
      setError(err.message);
    }
  }

  useEffect(() => {
    load();
  }, [moduleName]);

  return (
    <>
      <div className="grid-two">
        <div className="panel">
          <h3>{t("integrationsStatus")}</h3>
          {status && (
            <div className="table-placeholder">
              {Object.entries(status).map(([k, v]) => (
                <div key={k} style={{ marginBottom: 8 }}><b>{k}:</b> {String(v)}</div>
              ))}
            </div>
          )}
        </div>

        <div className="panel">
          <h3>{t("backupScheduler")}</h3>
          {scheduler && (
            <div className="table-placeholder">
              {Object.entries(scheduler).map(([k, v]) => (
                <div key={k} style={{ marginBottom: 8 }}><b>{k}:</b> {String(v)}</div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="grid-two">
        <div className="panel">
          <h3>{t("notificationTemplates")}</h3>
          {templates && (
            <div className="table-placeholder">
              {Object.entries(templates).map(([k, v]) => (
                <div key={k} style={{ marginBottom: 12 }}>
                  <b>{k}</b>
                  <div>{String(v)}</div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="panel">
          <h3>{t("excelValidationRules")}</h3>
          <select value={moduleName} onChange={(e) => setModuleName(e.target.value)}>
            <option value="products">{t("products")}</option>
            <option value="customers">{t("customers")}</option>
            <option value="suppliers">{t("suppliers")}</option>
          </select>
          {validation && (
            <ul style={{ marginTop: 12 }}>
              {(validation.rules || []).map((rule, idx) => <li key={idx}>{rule}</li>)}
            </ul>
          )}
        </div>
      </div>

      {error && <div className="error-text">{error}</div>}
    </>
  );
}
