import React, { useEffect, useState } from "react";
import DataTable from "../components/DataTable";
import { apiFetch } from "../api";

export default function SimpleCrudPage({ title, endpoint, columns, fields, t }) {
  const [rows, setRows] = useState([]);
  const [form, setForm] = useState(Object.fromEntries(fields.map((f) => [f.key, ""])));
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  function load() {
    apiFetch(endpoint).then(setRows).catch((err) => setError(err.message));
  }

  useEffect(() => {
    load();
  }, [endpoint]);

  async function submit(e) {
    e.preventDefault();
    try {
      setError("");
      setMessage("");
      await apiFetch(`${endpoint}/`, {
        method: "POST",
        body: JSON.stringify(form),
      });
      setMessage(t("saved"));
      setForm(Object.fromEntries(fields.map((f) => [f.key, ""])));
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <>
      <div className="panel">
        <h3>{title}</h3>
        <form className="form-grid" onSubmit={submit}>
          {fields.map((f) => (
            <input
              key={f.key}
              placeholder={f.label}
              value={form[f.key]}
              onChange={(e) => setForm({ ...form, [f.key]: e.target.value })}
            />
          ))}
          <button className="primary-btn" type="submit">{t("save")}</button>
        </form>
        {error && <div className="error-text">{error}</div>}
        {message && <div className="success-text">{message}</div>}
      </div>
      <div className="panel">
        <DataTable columns={columns} rows={rows} />
      </div>
    </>
  );
}
