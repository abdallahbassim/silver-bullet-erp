import React, { useState } from "react";
import { apiFetch, getToken } from "../api";
import { useTranslation } from "react-i18next";

export default function ReceiptPage() {
  const { t } = useTranslation();
  const [saleId, setSaleId] = useState("");
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  async function load() {
    try {
      setError("");
      const res = await apiFetch(`/reports/sales-invoice/${saleId}`);
      setData(res);
    } catch (err) {
      setError(err.message);
    }
  }

  async function downloadDeliveryNote() {
    try {
      setError("");
      const response = await fetch(`http://127.0.0.1:8000/pdf/delivery-note/${saleId}`, {
        headers: { Authorization: `Bearer ${getToken()}` },
      });
      if (!response.ok) throw new Error("PDF export failed");
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `delivery_note_${saleId}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <>
      <div className="panel">
        <h3>{t("receiptPrinter")}</h3>
        <div className="header-row">
          <input value={saleId} onChange={(e) => setSaleId(e.target.value)} placeholder={t("saleId")} />
          <button className="primary-btn" onClick={load}>{t("load")}</button>
          <button className="secondary-btn" onClick={() => window.print()}>{t("print")}</button>
          <button className="secondary-btn" onClick={downloadDeliveryNote}>{t("deliveryNotePdf")}</button>
        </div>
        {error && <div className="error-text">{error}</div>}
      </div>

      {data && (
        <div className="receipt-paper">
          <h3 style={{ margin: 0 }}>{t("salesReceipt")}</h3>
          <div>{data.invoice_no}</div>
          <div>{data.date}</div>
          <hr />
          {(data.items || []).map((item, idx) => (
            <div key={idx} className="receipt-row">
              <span>{item.product_id} x {item.quantity}</span>
              <span>{item.line_total}</span>
            </div>
          ))}
          <hr />
          <div className="receipt-row"><strong>{t("paid")}</strong><strong>{data.paid_amount}</strong></div>
          <div className="receipt-row"><strong>{t("total")}</strong><strong>{data.total_amount}</strong></div>
          <div style={{ textAlign: "center", marginTop: 12 }}>{t("thankYou")}</div>
        </div>
      )}
    </>
  );
}
