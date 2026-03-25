import React from "react";
import { useTranslation } from "react-i18next";
import SimpleCrudPage from "./SimpleCrudPage";

export default function ExpensesPage() {
  const { t } = useTranslation();
  return (
    <SimpleCrudPage
      title={t("expenses")}
      endpoint="/expenses"
      t={t}
      fields={[
        { key: "category", label: t("category") },
        { key: "description", label: t("description") },
        { key: "amount", label: t("amount") },
        { key: "location", label: t("location") },
      ]}
      columns={[
        { key: "id", label: "ID" },
        { key: "category", label: t("category") },
        { key: "description", label: t("description") },
        { key: "amount", label: t("amount") },
        { key: "location", label: t("location") },
        { key: "expense_date", label: t("date") },
      ]}
    />
  );
}
