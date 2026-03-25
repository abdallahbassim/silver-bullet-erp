import React, { useEffect, useState } from "react";
import { apiFetch } from "../api";
import DataTable from "../components/DataTable";
import { useTranslation } from "react-i18next";

export default function ScopePage() {
  const { t } = useTranslation();
  const [data, setData] = useState({ companies: [], branches: [], warehouses: [] });
  const [error, setError] = useState("");

  useEffect(() => {
    apiFetch("/scope/options")
      .then(setData)
      .catch((err) => setError(err.message));
  }, []);

  return (
    <>
      {error && <div className="error-text">{error}</div>}
      <div className="grid-two">
        <div className="panel">
          <h3>{t("companies")}</h3>
          <DataTable
            columns={[
              { key: "id", label: "ID" },
              { key: "name", label: t("companyName") },
              { key: "code", label: t("companyCode") },
            ]}
            rows={data.companies || []}
          />
        </div>
        <div className="panel">
          <h3>{t("branches")}</h3>
          <DataTable
            columns={[
              { key: "id", label: "ID" },
              { key: "name", label: t("branchName") },
              { key: "code", label: t("branchCode") },
              { key: "company_id", label: t("company") },
            ]}
            rows={data.branches || []}
          />
        </div>
      </div>
      <div className="panel">
        <h3>{t("warehouses")}</h3>
        <DataTable
          columns={[
            { key: "id", label: "ID" },
            { key: "name", label: t("warehouse") },
            { key: "company_id", label: t("company") },
            { key: "branch_id", label: t("branch") },
          ]}
          rows={data.warehouses || []}
        />
      </div>
    </>
  );
}
