import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import NotificationBell from "./NotificationBell";
import { clearToken, apiFetch } from "../api";
import { useTheme } from "../theme.jsx";

function SearchSection({ title, rows, renderItem }) {
  if (!rows || rows.length === 0) return null;
  return (
    <div style={{ marginTop: 10 }}>
      <strong>{title}</strong>
      <div style={{ marginTop: 6, display: "grid", gap: 6 }}>
        {rows.slice(0, 5).map(renderItem)}
      </div>
    </div>
  );
}

export default function Topbar({ onLogout, title, currentUser }) {
  const { t, i18n } = useTranslation();
  const { theme, toggleTheme } = useTheme();
  const [q, setQ] = useState("");
  const [results, setResults] = useState(null);
  const [error, setError] = useState("");

  async function searchAll(e) {
    e.preventDefault();
    if (!q.trim()) {
      setResults(null);
      return;
    }
    try {
      setError("");
      const data = await apiFetch(`/search/?q=${encodeURIComponent(q)}`);
      setResults(data);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <header className="topbar">
      <div style={{ minWidth: 220 }}>
        <strong>{title || t("dashboard")}</strong>
        {currentUser && (
          <div style={{ fontSize: 12, color: "#6b7280", marginTop: 4 }}>
            {currentUser.full_name} · {t("roleId")}: {currentUser.role_id}
          </div>
        )}
      </div>

      <div style={{ flex: 1, maxWidth: 620, position: "relative" }}>
        <form onSubmit={searchAll} className="header-row">
          <input
            style={{ flex: 1 }}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={t("globalSearch")}
          />
          <button className="secondary-btn" type="submit">{t("search")}</button>
        </form>
        {error && <div className="error-text">{error}</div>}
        {results && (
          <div className="search-popover">
            <strong>{t("searchResults")}</strong>

            <SearchSection
              title={t("products")}
              rows={results.products}
              renderItem={(row) => (
                <div key={`p-${row.id}`} className="search-item">
                  <div><b>{row.part_number}</b> - {row.name}</div>
                  <div style={{ color: "#6b7280", fontSize: 12 }}>{row.barcode || row.qr_code || ""}</div>
                </div>
              )}
            />

            <SearchSection
              title={t("customers")}
              rows={results.customers}
              renderItem={(row) => (
                <div key={`c-${row.id}`} className="search-item">
                  <div><b>{row.name}</b></div>
                  <div style={{ color: "#6b7280", fontSize: 12 }}>{t("balance")}: {row.balance}</div>
                </div>
              )}
            />

            <SearchSection
              title={t("suppliers")}
              rows={results.suppliers}
              renderItem={(row) => (
                <div key={`s-${row.id}`} className="search-item">
                  <div><b>{row.name}</b></div>
                  <div style={{ color: "#6b7280", fontSize: 12 }}>{t("balance")}: {row.balance}</div>
                </div>
              )}
            />

            <SearchSection
              title={t("sales")}
              rows={results.sales}
              renderItem={(row) => (
                <div key={`sale-${row.id}`} className="search-item">
                  <div><b>{t("salesInvoice")} #{row.id}</b></div>
                  <div style={{ color: "#6b7280", fontSize: 12 }}>{t("total")}: {row.total_amount}</div>
                </div>
              )}
            />

            <SearchSection
              title={t("purchases")}
              rows={results.purchases}
              renderItem={(row) => (
                <div key={`pur-${row.id}`} className="search-item">
                  <div><b>{t("purchaseInvoice")} #{row.id}</b></div>
                  <div style={{ color: "#6b7280", fontSize: 12 }}>{t("total")}: {row.total_amount}</div>
                </div>
              )}
            />
          </div>
        )}
      </div>

      <div className="lang-group">
        <span>{t("language")}:</span>
        <button className="lang-btn" onClick={() => i18n.changeLanguage("en")} type="button">EN</button>
        <button className="lang-btn" onClick={() => i18n.changeLanguage("ar")} type="button">AR</button>
        <button className="secondary-btn" onClick={toggleTheme} type="button">{theme === "light" ? t("darkMode") : t("lightMode")}</button>
        <button
          className="secondary-btn"
          onClick={() => {
            clearToken();
            onLogout();
          }}
          type="button"
        >
          {t("logout")}
        </button>
        <NotificationBell />
      </div>
    </header>
  );
}
