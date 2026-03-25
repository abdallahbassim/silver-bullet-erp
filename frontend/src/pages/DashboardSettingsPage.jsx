import React from "react";
import { useTranslation } from "react-i18next";

export default function DashboardSettingsPage() {
  const { t } = useTranslation();
  return (
    <div className="panel">
      <h3>{t("dashboardSettings")}</h3>
      <p>{t("dashboardSettingsHelp")}</p>
      <div className="table-placeholder">
        <p>{t("dashboardSettingsNote")}</p>
      </div>
    </div>
  );
}
