import React, { useEffect, useState } from "react";
import { apiFetch, getToken } from "../api";
import DataTable from "../components/DataTable";
import { useTranslation } from "react-i18next";

export default function InvoicePage({ type }) {
  const { t } = useTranslation();
  const [docId, setDocId] = useState("");
  const [invoice, setInvoice] = useState(null);
  const [settings, setSettings] = useState(null);
  const [error, setError] = useState("");

  const reportPath = type === "sale" ? "/reports/sales-invoice" : "/reports/purchase-invoice";
  const pdfPath = type === "sale" ? "/pdf/sales-invoice" : "/pdf/purchase-invoice";
  const title = type === "sale" ? t("salesInvoice") : t("purchaseInvoice");

  useEffect(() => {
    apiFetch("/settings/company").then(setSettings).catch(() => {});
  }, []);

  async function loadInvoice() {
    try {
      setError("");
      const data = await apiFetch(`${reportPath}/${docId}`);
      setInvoice(data);
    } catch (err) {
      setError(err.message);
    }
  }

  function printPage() {
    window.print();
  }

  async function downloadPdf() {
    try {
      setError("");
      const response = await fetch(`http://127.0.0.1:8000${pdfPath}/${docId}`, {
        headers: { Authorization: `Bearer ${getToken()}` },
      });
      if (!response.ok) throw new Error("PDF export failed");
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${type}_invoice_${docId}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err.message);
    }
  }

  const primary = settings?.invoice_primary_color || "#111827";
  const secondary = settings?.invoice_secondary_color || "#6b7280";

  return (
    <>
      <div className="panel">
        <h3>{title}</h3>
        <div className="header-row">
          <input value={docId} onChange={(e) => setDocId(e.target.value)} placeholder={t("documentId")} />
          <button className="primary-btn" onClick={loadInvoice}>{t("load")}</button>
          <button className="secondary-btn" onClick={printPage}>{t("print")}</button>
          <button className="secondary-btn" onClick={downloadPdf}>{t("downloadPdf")}</button>
        </div>
        {error && <div className="error-text">{error}</div>}
      </div>

      {invoice && (
        <div className="panel invoice-print" style={{ borderTop: `6px solid ${primary}` }}>
          <div className="invoice-head">
            <div style={{ display: "flex", gap: 16, alignItems: "center" }}>
              {settings?.logo_path && (
                <img
                  src={`http://127.0.0.1:8000${settings.logo_path}`}
                  alt="Logo"
                  style={{ maxHeight: 70, maxWidth: 120 }}
                />
              )}
              <div>
                <h2 style={{ margin: 0, color: primary }}>{title}</h2>
                <div style={{ color: secondary }}>{invoice.invoice_no}</div>
                <div style={{ color: secondary }}>{settings?.company_name_en}</div>
                <div style={{ color: secondary }}>{settings?.company_name_ar}</div>
              </div>
            </div>
            <div style={{ color: secondary }}>{invoice.date}</div>
          </div>

          <div className="invoice-meta">
            <div>{type === "sale" ? t("customerId") : t("supplierId")}: {type === "sale" ? invoice.customer_id : invoice.supplier_id}</div>
            <div>{t("warehouse")}: {invoice.warehouse_id}</div>
            <div>{t("status")}: {invoice.payment_status}</div>
            <div>{t("paid")}: {invoice.paid_amount}</div>
          </div>

          <div style={{ marginTop: 16 }}>
            <DataTable
              columns={[
                { key: "product_id", label: t("product") },
                { key: "quantity", label: t("quantity") },
                { key: "unit_price", label: t("unitPrice") },
                { key: "line_total", label: t("total") },
              ]}
              rows={invoice.items || []}
            />
          </div>

          <div className="invoice-total" style={{ color: primary }}>
            {t("total")}: {invoice.total_amount}
          </div>

          {settings?.invoice_footer_text && (
            <div style={{ marginTop: 24, color: secondary, textAlign: "center" }}>
              {settings.invoice_footer_text}
            </div>
          )}
        </div>
      )}
    </>
  );
}
