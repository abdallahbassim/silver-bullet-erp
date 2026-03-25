import React, { useState } from "react";
import { getToken } from "../api";
import { useTranslation } from "react-i18next";

export default function BackupPage() {
  const { t } = useTranslation();
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function downloadOfflineBackup() {
    try {
      setError("");
      setMessage("");
      const response = await fetch("http://127.0.0.1:8000/backup/offline", {
        headers: { Authorization: `Bearer ${getToken()}` },
      });
      if (!response.ok) throw new Error("Offline backup failed");
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "erp_backup.zip";
      a.click();
      URL.revokeObjectURL(url);
      setMessage(t("backupDone"));
    } catch (err) {
      setError(err.message);
    }
  }

  async function uploadOneDrive() {
    try {
      setError("");
      setMessage("");
      const response = await fetch("http://127.0.0.1:8000/backup/onedrive", {
        method: "POST",
        headers: { Authorization: `Bearer ${getToken()}` },
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || "OneDrive backup failed");
      setMessage(data.message);
    } catch (err) {
      setError(err.message);
    }
  }

  async function uploadGoogleDrive() {
    try {
      setError("");
      setMessage("");
      const response = await fetch("http://127.0.0.1:8000/backup/gdrive", {
        method: "POST",
        headers: { Authorization: `Bearer ${getToken()}` },
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || "Google Drive backup failed");
      setMessage(data.message);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="panel">
      <h3>{t("backup")}</h3>
      <p>{t("backupHelp")}</p>
      <div className="header-row" style={{ marginTop: 16 }}>
        <button className="primary-btn" onClick={downloadOfflineBackup}>{t("offlineBackup")}</button>
        <button className="secondary-btn" onClick={uploadOneDrive}>{t("backupOneDrive")}</button>
        <button className="secondary-btn" onClick={uploadGoogleDrive}>{t("backupGoogleDrive")}</button>
      </div>
      <div className="panel" style={{ marginTop: 16 }}>
        <strong>{t("cloudBackupNoteTitle")}</strong>
        <p>{t("cloudBackupNote")}</p>
        <code>ONEDRIVE_ACCESS_TOKEN</code><br />
        <code>ONEDRIVE_FOLDER</code><br />
        <code>GDRIVE_SERVICE_ACCOUNT_FILE</code><br />
        <code>GDRIVE_FOLDER_ID</code>
      </div>
      {error && <div className="error-text">{error}</div>}
      {message && <div className="success-text">{message}</div>}
    </div>
  );
}
