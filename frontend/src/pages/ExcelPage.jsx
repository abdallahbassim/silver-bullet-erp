import React, { useRef, useState } from "react";
import { apiFetch, getToken } from "../api";
import { useTranslation } from "react-i18next";

export default function ExcelPage() {
  const { t } = useTranslation();
  const fileRef = useRef(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function exportProducts() {
    try {
      setError(""); setMessage("");
      const response = await fetch("http://127.0.0.1:8000/excel/products/export", {
        headers: { Authorization: `Bearer ${getToken()}` },
      });
      if (!response.ok) throw new Error("Export failed");
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "products.xlsx";
      a.click();
      URL.revokeObjectURL(url);
      setMessage(t("exportDone"));
    } catch (err) {
      setError(err.message);
    }
  }

  async function importProducts() {
    try {
      setError(""); setMessage("");
      const file = fileRef.current?.files?.[0];
      if (!file) throw new Error(t("selectFile"));
      const formData = new FormData();
      formData.append("file", file);

      const response = await fetch("http://127.0.0.1:8000/excel/products/import", {
        method: "POST",
        headers: { Authorization: `Bearer ${getToken()}` },
        body: formData,
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.detail || "Import failed");
      }

      const result = await response.json();
      setMessage(`${t("importDone")}: ${JSON.stringify(result)}`);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="panel">
      <h3>{t("excel")}</h3>
      <div className="header-row" style={{ marginBottom: 16 }}>
        <button className="primary-btn" onClick={exportProducts}>{t("exportProducts")}</button>
      </div>
      <div className="header-row">
        <input type="file" ref={fileRef} accept=".xlsx" />
        <button className="primary-btn" onClick={importProducts}>{t("importProducts")}</button>
      </div>
      {error && <div className="error-text">{error}</div>}
      {message && <div className="success-text">{message}</div>}
    </div>
  );
}
