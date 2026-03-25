import React from "react";
import { useTranslation } from "react-i18next";

export default function MobileHubPage({ setPage }) {
  const { t } = useTranslation();

  return (
    <div className="panel">
      <h3>{t("mobileHub")}</h3>
      <p>{t("mobileHubHelp")}</p>
      <div className="grid-two" style={{ marginTop: 16 }}>
        <div className="mobile-feature-card">
          <h4>{t("mobileSales")}</h4>
          <p>{t("mobileSalesHelp")}</p>
          <button className="primary-btn" onClick={() => setPage("mobile_sales")}>{t("open")}</button>
        </div>

        <div className="mobile-feature-card">
          <h4>{t("scan")}</h4>
          <p>{t("mobileScannerHelp")}</p>
          <button className="secondary-btn" onClick={() => setPage("scan")}>{t("openScanner")}</button>
        </div>
      </div>
    </div>
  );
}
