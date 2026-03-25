import React from "react";
import { useTranslation } from "react-i18next";
import SimpleCrudPage from "./SimpleCrudPage";

export default function EmployeesPage() {
  const { t } = useTranslation();
  return (
    <SimpleCrudPage
      title={t("employees")}
      endpoint="/employees"
      t={t}
      fields={[
        { key: "full_name", label: t("name") },
        { key: "job_title", label: t("jobTitle") },
        { key: "department", label: t("department") },
        { key: "branch", label: t("branch") },
        { key: "base_salary", label: t("baseSalary") },
        { key: "phone", label: t("phone") },
      ]}
      columns={[
        { key: "id", label: "ID" },
        { key: "full_name", label: t("name") },
        { key: "job_title", label: t("jobTitle") },
        { key: "department", label: t("department") },
        { key: "branch", label: t("branch") },
        { key: "base_salary", label: t("baseSalary") },
      ]}
    />
  );
}
