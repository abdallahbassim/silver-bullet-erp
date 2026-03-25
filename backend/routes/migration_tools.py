from pathlib import Path
from fastapi import APIRouter, Depends
from sqlalchemy import inspect
from sqlalchemy.orm import Session

from backend.database import get_db
from backend.dependencies import get_current_user

router = APIRouter(prefix="/migration-tools", tags=["Migration Tools"])


@router.get("/db-schema-summary")
def db_schema_summary(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    engine = db.get_bind()
    inspector = inspect(engine)
    tables = inspector.get_table_names()

    result = []
    for table in sorted(tables):
        cols = inspector.get_columns(table)
        result.append({
            "table_name": table,
            "column_count": len(cols),
            "columns": [c["name"] for c in cols],
        })

    return {
        "table_count": len(tables),
        "tables": result,
    }


@router.get("/migration-status")
def migration_status(
    current_user=Depends(get_current_user),
):
    versions_path = Path("alembic/versions")
    files = []
    if versions_path.exists():
        files = sorted([p.name for p in versions_path.glob("*.py") if p.is_file()])

    return {
        "migration_files_count": len(files),
        "migration_files": files,
        "recommendation": "Use alembic revision --autogenerate for future schema changes and avoid relying only on create_all.",
    }
