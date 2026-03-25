import React from "react";
import { useTranslation } from "react-i18next";

export default function MigrationsPage() {
  const { t } = useTranslation();

  const commands = [
    "source venv/bin/activate",
    "pip install -r requirements.txt",
    "alembic upgrade head",
    'alembic revision --autogenerate -m "new change"',
    "alembic downgrade -1",
  ];

  return (
    <div className="panel">
      <h3>{t("migrations")}</h3>
      <p>{t("migrationsHelp")}</p>
      <div className="table-placeholder">
        {commands.map((cmd, idx) => (
          <pre key={idx} style={{ margin: "10px 0", whiteSpace: "pre-wrap" }}>{cmd}</pre>
        ))}
      </div>
      <div className="panel" style={{ marginTop: 16 }}>
        <strong>{t("migrationNotes")}</strong>
        <p style={{ marginTop: 8 }}>
          {t("migrationNotesText")}
        </p>
      </div>
    </div>
  );
}
