import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { login, setToken } from "../api";

export default function LoginPage({ onLogin }) {
  const { t, i18n } = useTranslation();
  const [username, setUsername] = useState("admin");
  const [password, setPassword] = useState("admin123");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit() {
    try {
      setLoading(true);
      setError("");
      const result = await login(username, password);
      setToken(result.access_token);
      onLogin();
    } catch (err) {
      setError(err.message || "Login failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="login-wrapper">
      <div className="login-card">
        <h2>{t("login")}</h2>
        <p>{t("welcome")}</p>

        <label>{t("username")}</label>
        <input value={username} onChange={(e) => setUsername(e.target.value)} placeholder={t("username")} />

        <label>{t("password")}</label>
        <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder={t("password")} />

        <button onClick={submit} disabled={loading}>{loading ? t("loading") : t("login")}</button>

        {error && <div className="error-text">{error}</div>}

        <div style={{ marginTop: 16 }} className="lang-group">
          <button className="lang-btn" onClick={() => i18n.changeLanguage("en")}>English</button>
          <button className="lang-btn" onClick={() => i18n.changeLanguage("ar")}>العربية</button>
        </div>
      </div>
    </div>
  );
}
