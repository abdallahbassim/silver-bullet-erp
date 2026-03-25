import React from "react";

export default function ReleaseNotesPage() {
  return (
    <div className="panel">
      <h3>Release Notes</h3>
      <p>This package is intended as the main build base for your ERP project.</p>
      <ul>
        <li>Backend: FastAPI + PostgreSQL</li>
        <li>Frontend: React + Vite</li>
        <li>Arabic/English with RTL/LTR</li>
        <li>JWT auth, roles, dashboard, stock, sales, purchases, HR, expenses</li>
        <li>Excel import/export and backup support</li>
      </ul>
      <p>Before production use, add stronger validation, auditing, and full automated tests.</p>
    </div>
  );
}
