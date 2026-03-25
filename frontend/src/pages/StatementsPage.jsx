import React, { useEffect, useState } from "react";
import { apiFetch } from "../api";
import DataTable from "../components/DataTable";
import { useTranslation } from "react-i18next";

export default function StatementsPage({ type }) {
  const { t } = useTranslation();
  const [parties, setParties] = useState([]);
  const [selected, setSelected] = useState("");
  const [statement, setStatement] = useState(null);
  const [error, setError] = useState("");

  const partyEndpoint = type === "customer" ? "/customers" : "/suppliers";
  const reportPath = type === "customer" ? "/reports/customer-statement" : "/reports/supplier-statement";
  const label = type === "customer" ? t("customerStatement") : t("supplierStatement");

  useEffect(() => {
    apiFetch(partyEndpoint).then(setParties).catch((err) => setError(err.message));
  }, [partyEndpoint]);

  async function loadStatement() {
    try {
      setError("");
      const data = await apiFetch(`${reportPath}/${selected}`);
      setStatement(data);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <>
      <div className="panel">
        <h3>{label}</h3>
        <div className="header-row">
          <select value={selected} onChange={(e) => setSelected(e.target.value)}>
            <option value="">{type === "customer" ? t("customer") : t("supplier")}</option>
            {parties.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
          <button className="primary-btn" onClick={loadStatement}>{t("load")}</button>
        </div>
        {error && <div className="error-text">{error}</div>}
      </div>

      {statement && (
        <div className="panel">
          <div className="header-row">
            <strong>{type === "customer" ? statement.customer.name : statement.supplier.name}</strong>
            <strong>{t("balance")}: {type === "customer" ? statement.customer.balance : statement.supplier.balance}</strong>
          </div>
          <DataTable
            columns={[
              { key: "id", label: "ID" },
              { key: "date", label: t("date") },
              { key: "type", label: t("type") },
              { key: "total_amount", label: t("total") },
              { key: "paid_amount", label: t("paid") },
              { key: "payment_status", label: t("status") },
            ]}
            rows={statement.transactions || []}
          />
        </div>
      )}
    </>
  );
}
