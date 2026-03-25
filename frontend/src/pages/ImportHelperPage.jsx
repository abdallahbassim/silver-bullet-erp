import React, { useState } from "react";
import { getToken } from "../api";
import { useTranslation } from "react-i18next";

export default function ImportHelperPage() {
  const { t } = useTranslation();
  const [file, setFile] = useState(null);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");

  async function upload() {
    try {
      setError("");
      setResult(null);
      if (!file) throw new Error(t("selectExcelFile"));

      const formData = new FormData();
      formData.append("file", file);

      const response = await fetch("http://127.0.0.1:8000/excel/products/import", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${getToken()}`,
        },
        body: formData,
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || "Import failed");
      setResult(data);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="panel">
      <h3>{t("importHelper")}</h3>
      <div className="header-row">
        <input type="file" accept=".xlsx" onChange={(e) => setFile(e.target.files[0])} />
        <button className="primary-btn" onClick={upload}>{t("importExcel")}</button>
      </div>

      {error && <div className="error-text">{error}</div>}

      {result && (
        <div style={{ marginTop: 16 }}>
          <div><b>{t("created")}:</b> {result.created}</div>
          <div><b>{t("skipped")}:</b> {result.skipped}</div>
          <div style={{ marginTop: 12 }}>
            <b>{t("importErrors")}:</b>
            <div className="table-placeholder" style={{ marginTop: 8 }}>
              {(result.errors || []).length === 0 ? (
                <div>{t("noErrors")}</div>
              ) : (
                result.errors.map((e, idx) => (
                  <div key={idx} style={{ marginBottom: 8 }}>
                    row {e.row} - {e.field}: {e.message}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
