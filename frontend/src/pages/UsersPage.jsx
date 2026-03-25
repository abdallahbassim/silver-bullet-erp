import React, { useEffect, useState } from "react";
import { apiFetch } from "../api";
import DataTable from "../components/DataTable";
import { useTranslation } from "react-i18next";

export default function UsersPage() {
  const { t } = useTranslation();
  const [roles, setRoles] = useState([]);
  const [users, setUsers] = useState([]);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [roleName, setRoleName] = useState("");
  const [userForm, setUserForm] = useState({
    username: "",
    full_name: "",
    password: "",
    role_id: "",
    preferred_language: "en",
  });

  function loadAll() {
    Promise.all([apiFetch("/roles"), apiFetch("/users")])
      .then(([r, u]) => { setRoles(r); setUsers(u); })
      .catch((err) => setError(err.message));
  }

  useEffect(() => { loadAll(); }, []);

  async function addRole(e) {
    e.preventDefault();
    try {
      setError(""); setMessage("");
      await apiFetch("/roles", {
        method: "POST",
        body: JSON.stringify({ name: roleName }),
      });
      setRoleName("");
      setMessage(t("saved"));
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  }

  async function addUser(e) {
    e.preventDefault();
    try {
      setError(""); setMessage("");
      await apiFetch("/users", {
        method: "POST",
        body: JSON.stringify({
          ...userForm,
          role_id: Number(userForm.role_id),
        }),
      });
      setUserForm({ username: "", full_name: "", password: "", role_id: "", preferred_language: "en" });
      setMessage(t("saved"));
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <>
      <div className="grid-two">
        <div className="panel">
          <h3>{t("roles")}</h3>
          <form onSubmit={addRole} className="form-grid">
            <input placeholder={t("roleName")} value={roleName} onChange={(e) => setRoleName(e.target.value)} />
            <button className="primary-btn" type="submit">{t("save")}</button>
          </form>
          <DataTable columns={[{key:"id",label:"ID"},{key:"name",label:t("name")}]} rows={roles} />
        </div>

        <div className="panel">
          <h3>{t("users")}</h3>
          <form onSubmit={addUser} className="form-grid">
            <input placeholder={t("username")} value={userForm.username} onChange={(e) => setUserForm({...userForm, username: e.target.value})} />
            <input placeholder={t("fullName")} value={userForm.full_name} onChange={(e) => setUserForm({...userForm, full_name: e.target.value})} />
            <input type="password" placeholder={t("password")} value={userForm.password} onChange={(e) => setUserForm({...userForm, password: e.target.value})} />
            <select value={userForm.role_id} onChange={(e) => setUserForm({...userForm, role_id: e.target.value})}>
              <option value="">{t("role")}</option>
              {roles.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
            </select>
            <select value={userForm.preferred_language} onChange={(e) => setUserForm({...userForm, preferred_language: e.target.value})}>
              <option value="en">English</option>
              <option value="ar">العربية</option>
            </select>
            <button className="primary-btn" type="submit">{t("save")}</button>
          </form>
        </div>
      </div>

      {error && <div className="error-text">{error}</div>}
      {message && <div className="success-text">{message}</div>}

      <div className="panel">
        <DataTable
          columns={[
            { key: "id", label: "ID" },
            { key: "username", label: t("username") },
            { key: "full_name", label: t("fullName") },
            { key: "role_id", label: t("role") },
            { key: "preferred_language", label: t("language") },
            { key: "is_active", label: t("active") },
          ]}
          rows={users}
        />
      </div>
    </>
  );
}
