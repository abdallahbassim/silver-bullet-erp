import React, { useEffect, useState } from "react";
import { getToken } from "../api";
import { useTranslation } from "react-i18next";

export default function SettingsPage() {
  const { t } = useTranslation();
  const [form, setForm] = useState({
    company_name_en: "",
    company_name_ar: "",
    default_language: "en",
    currency_code: "EGP",
    timezone: "Africa/Cairo",
    invoice_primary_color: "#111827",
    invoice_secondary_color: "#6b7280",
    invoice_footer_text: "",
    invoice_show_company_ar: "yes",
    invoice_show_logo: "yes",
  });
  const [logo, setLogo] = useState(null);
  const [logoPath, setLogoPath] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("http://127.0.0.1:8000/settings/company", {
      headers: { Authorization: `Bearer ${getToken()}` },
    })
      .then((r) => r.json())
      .then((data) => {
        if (data) {
          setForm({
            company_name_en: data.company_name_en || "",
            company_name_ar: data.company_name_ar || "",
            default_language: data.default_language || "en",
            currency_code: data.currency_code || "EGP",
            timezone: data.timezone || "Africa/Cairo",
            invoice_primary_color: data.invoice_primary_color || "#111827",
            invoice_secondary_color: data.invoice_secondary_color || "#6b7280",
            invoice_footer_text: data.invoice_footer_text || "",
            invoice_show_company_ar: data.invoice_show_company_ar || "yes",
            invoice_show_logo: data.invoice_show_logo || "yes",
          });
          setLogoPath(data.logo_path || "");
        }
      })
      .catch((err) => setError(err.message));
  }, []);

  async function save(e) {
    e.preventDefault();
    try {
      setError("");
      setMessage("");

      const formData = new FormData();
      Object.entries(form).forEach(([key, value]) => formData.append(key, value));
      if (logo) formData.append("logo", logo);

      const response = await fetch("http://127.0.0.1:8000/settings/company", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${getToken()}`,
        },
        body: formData,
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || "Save failed");

      setMessage(t("saved"));
      setLogoPath(data.logo_path || "");
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="panel">
      <h3>{t("settings")}</h3>
      <form className="form-grid" onSubmit={save}>
        <input placeholder={t("companyNameEn")} value={form.company_name_en} onChange={(e) => setForm({ ...form, company_name_en: e.target.value })} />
        <input placeholder={t("companyNameAr")} value={form.company_name_ar} onChange={(e) => setForm({ ...form, company_name_ar: e.target.value })} />
        <input placeholder={t("defaultLanguage")} value={form.default_language} onChange={(e) => setForm({ ...form, default_language: e.target.value })} />
        <input placeholder={t("currency")} value={form.currency_code} onChange={(e) => setForm({ ...form, currency_code: e.target.value })} />
        <input placeholder={t("timezone")} value={form.timezone} onChange={(e) => setForm({ ...form, timezone: e.target.value })} />

        <label>{t("invoicePrimaryColor")}</label>
        <input type="color" value={form.invoice_primary_color} onChange={(e) => setForm({ ...form, invoice_primary_color: e.target.value })} />

        <label>{t("invoiceSecondaryColor")}</label>
        <input type="color" value={form.invoice_secondary_color} onChange={(e) => setForm({ ...form, invoice_secondary_color: e.target.value })} />

        <input placeholder={t("invoiceFooterText")} value={form.invoice_footer_text} onChange={(e) => setForm({ ...form, invoice_footer_text: e.target.value })} />

        <select value={form.invoice_show_company_ar} onChange={(e) => setForm({ ...form, invoice_show_company_ar: e.target.value })}>
          <option value="yes">{t("showArabicName")}</option>
          <option value="no">{t("hideArabicName")}</option>
        </select>

        <select value={form.invoice_show_logo} onChange={(e) => setForm({ ...form, invoice_show_logo: e.target.value })}>
          <option value="yes">{t("showLogo")}</option>
          <option value="no">{t("hideLogo")}</option>
        </select>

        <input type="file" accept="image/*" onChange={(e) => setLogo(e.target.files[0])} />

        <button className="primary-btn" type="submit">{t("save")}</button>
      </form>

      {logoPath && (
        <div style={{ marginTop: 20 }}>
          <img
            src={`http://127.0.0.1:8000${logoPath}`}
            alt="Company Logo"
            style={{ maxHeight: 100 }}
          />
        </div>
      )}

      {error && <div className="error-text">{error}</div>}
      {message && <div className="success-text">{message}</div>}
    </div>
  );
}
