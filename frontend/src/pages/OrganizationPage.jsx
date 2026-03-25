import React, { useEffect, useState } from "react";
import { apiFetch } from "../api";
import DataTable from "../components/DataTable";
import { useTranslation } from "react-i18next";

export default function OrganizationPage() {
  const { t } = useTranslation();
  const [companies, setCompanies] = useState([]);
  const [branches, setBranches] = useState([]);
  const [companyForm, setCompanyForm] = useState({ name: "", code: "" });
  const [branchForm, setBranchForm] = useState({ company_id: "", name: "", code: "", address: "" });
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  function loadAll() {
    Promise.all([
      apiFetch("/organization/companies"),
      apiFetch("/organization/branches"),
    ])
      .then(([c, b]) => {
        setCompanies(c);
        setBranches(b);
      })
      .catch((err) => setError(err.message));
  }

  useEffect(() => {
    loadAll();
  }, []);

  async function createCompany(e) {
    e.preventDefault();
    try {
      setError(""); setMessage("");
      await apiFetch("/organization/companies", {
        method: "POST",
        body: JSON.stringify({
          name: companyForm.name,
          code: companyForm.code,
          is_active: true,
        }),
      });
      setMessage(t("saved"));
      setCompanyForm({ name: "", code: "" });
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  }

  async function createBranch(e) {
    e.preventDefault();
    try {
      setError(""); setMessage("");
      await apiFetch("/organization/branches", {
        method: "POST",
        body: JSON.stringify({
          company_id: Number(branchForm.company_id),
          name: branchForm.name,
          code: branchForm.code,
          address: branchForm.address || null,
          is_active: true,
        }),
      });
      setMessage(t("saved"));
      setBranchForm({ company_id: "", name: "", code: "", address: "" });
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <>
      <div className="grid-two">
        <div className="panel">
          <h3>{t("companies")}</h3>
          <form className="form-grid" onSubmit={createCompany}>
            <input placeholder={t("companyName")} value={companyForm.name} onChange={(e) => setCompanyForm({ ...companyForm, name: e.target.value })} />
            <input placeholder={t("companyCode")} value={companyForm.code} onChange={(e) => setCompanyForm({ ...companyForm, code: e.target.value })} />
            <button className="primary-btn" type="submit">{t("save")}</button>
          </form>
          <div style={{ marginTop: 16 }}>
            <DataTable
              columns={[
                { key: "id", label: "ID" },
                { key: "name", label: t("companyName") },
                { key: "code", label: t("companyCode") },
                { key: "is_active", label: t("status") },
              ]}
              rows={companies}
            />
          </div>
        </div>

        <div className="panel">
          <h3>{t("branches")}</h3>
          <form className="form-grid" onSubmit={createBranch}>
            <select value={branchForm.company_id} onChange={(e) => setBranchForm({ ...branchForm, company_id: e.target.value })}>
              <option value="">{t("company")}</option>
              {companies.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <input placeholder={t("branchName")} value={branchForm.name} onChange={(e) => setBranchForm({ ...branchForm, name: e.target.value })} />
            <input placeholder={t("branchCode")} value={branchForm.code} onChange={(e) => setBranchForm({ ...branchForm, code: e.target.value })} />
            <input placeholder={t("address")} value={branchForm.address} onChange={(e) => setBranchForm({ ...branchForm, address: e.target.value })} />
            <button className="primary-btn" type="submit">{t("save")}</button>
          </form>
          <div style={{ marginTop: 16 }}>
            <DataTable
              columns={[
                { key: "id", label: "ID" },
                { key: "company_id", label: t("company") },
                { key: "name", label: t("branchName") },
                { key: "code", label: t("branchCode") },
                { key: "address", label: t("address") },
              ]}
              rows={branches}
            />
          </div>
        </div>
      </div>

      {error && <div className="error-text">{error}</div>}
      {message && <div className="success-text">{message}</div>}
    </>
  );
}
