import React, { useEffect, useState } from "react";
import { apiFetch } from "../api";
import DataTable from "../components/DataTable";

export default function DocumentMessagesPage() {
  const [templates, setTemplates] = useState([]);
  const [logs, setLogs] = useState([]);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [form, setForm] = useState({
    channel: "email",
    recipient: "",
    document_type: "quotation",
    document_id: "",
    subject: "",
    message: "",
  });

  function load() {
    Promise.all([
      apiFetch("/document-messages/templates"),
      apiFetch("/document-messages/logs"),
    ]).then(([t, l]) => {
      setTemplates(t.templates || []);
      setLogs(l || []);
    }).catch(e => setErr(e.message));
  }

  useEffect(() => { load(); }, []);

  function applyTemplate(idx) {
    const t = templates[idx];
    if (!t) return;
    setForm({
      ...form,
      channel: t.channel || "email",
      document_type: t.document_type || "quotation",
      subject: t.subject || "",
      message: t.message || "",
    });
  }

  async function sendDoc(e) {
    e.preventDefault();
    try {
      setErr(""); setMsg("");
      const res = await apiFetch("/document-messages/send", {
        method: "POST",
        body: JSON.stringify({
          channel: form.channel,
          recipient: form.recipient,
          document_type: form.document_type,
          document_id: Number(form.document_id),
          subject: form.subject || null,
          message: form.message || null,
        }),
      });
      setMsg(res.message);
      setForm({
        channel: "email",
        recipient: "",
        document_type: "quotation",
        document_id: "",
        subject: "",
        message: "",
      })
      load();
    } catch (e) {
      setErr(e.message);
    }
  }

  return (
    <>
      <div className="grid-two">
        <div className="panel">
          <h3>WhatsApp / Email Sending</h3>
          <div className="header-row" style={{ marginBottom: 12 }}>
            {templates.map((t, idx) => (
              <button key={idx} className="secondary-btn" onClick={() => applyTemplate(idx)}>
                {t.document_type} / {t.channel}
              </button>
            ))}
          </div>

          <form className="form-grid" onSubmit={sendDoc}>
            <select value={form.channel} onChange={e => setForm({ ...form, channel: e.target.value })}>
              <option value="email">Email</option>
              <option value="whatsapp">WhatsApp</option>
            </select>
            <select value={form.document_type} onChange={e => setForm({ ...form, document_type: e.target.value })}>
              <option value="quotation">Quotation</option>
              <option value="sale">Invoice</option>
              <option value="sales_order">Sales Order</option>
            </select>
            <input placeholder="Recipient" value={form.recipient} onChange={e => setForm({ ...form, recipient: e.target.value })} />
            <input placeholder="Document ID" value={form.document_id} onChange={e => setForm({ ...form, document_id: e.target.value })} />
            <input placeholder="Subject" value={form.subject} onChange={e => setForm({ ...form, subject: e.target.value })} />
            <textarea rows="5" placeholder="Message" value={form.message} onChange={e => setForm({ ...form, message: e.target.value })} />
            <button className="primary-btn" type="submit">Send</button>
          </form>
        </div>

        <div className="panel">
          <h3>Send Log</h3>
          <DataTable
            columns={[
              { key: "id", label: "ID" },
              { key: "channel", label: "Channel" },
              { key: "recipient", label: "Recipient" },
              { key: "document_type", label: "Document Type" },
              { key: "document_id", label: "Document ID" },
              { key: "status", label: "Status" },
            ]}
            rows={logs}
          />
        </div>
      </div>

      {err && <div className="error-text">{err}</div>}
      {msg && <div className="success-text">{msg}</div>}
    </>
  );
}
