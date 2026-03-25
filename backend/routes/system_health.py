import os
import subprocess
from datetime import datetime
import shutil
from pathlib import Path
from urllib.parse import urlparse

from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import FileResponse
from sqlalchemy import text
from sqlalchemy.orm import Session

from backend.database import get_db
from backend.dependencies import get_current_user

router = APIRouter(prefix="/system-health", tags=["System Health"])

BACKUP_DIR = Path("backups")
BACKUP_DIR.mkdir(exist_ok=True)


def _parse_db_url(db_url: str):
    parsed = urlparse(db_url)
    if parsed.scheme not in {"postgresql", "postgres"}:
        raise HTTPException(status_code=400, detail="Only PostgreSQL is supported for backup and restore")
    return {
        "dbname": parsed.path.lstrip("/"),
        "user": parsed.username or "",
        "password": parsed.password or "",
        "host": parsed.hostname or "localhost",
        "port": str(parsed.port or 5432),
    }


def _pg_env(parsed):
    env = os.environ.copy()
    if parsed["password"]:
        env["PGPASSWORD"] = parsed["password"]
    return env


@router.get("/status")
def system_status(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    db_status = "ok"
    db_error = None
    try:
        db.execute(text("SELECT 1"))
    except Exception as exc:
        db_status = "error"
        db_error = str(exc)

    db_url = os.getenv("DATABASE_URL", "")
    pg_dump_available = shutil.which("pg_dump") is not None
    psql_available = shutil.which("psql") is not None

    return {
        "database": db_status,
        "database_error": db_error,
        "server_time": datetime.utcnow().isoformat(),
        "backup_dir_exists": BACKUP_DIR.exists(),
        "backup_files_count": len(list(BACKUP_DIR.glob("*.sql"))),
        "pg_dump_available": pg_dump_available,
        "psql_available": psql_available,
        "database_url_configured": bool(db_url),
    }


@router.post("/backup")
def create_backup(
    current_user=Depends(get_current_user),
):
    db_url = os.getenv("DATABASE_URL", "")
    if not db_url:
        raise HTTPException(status_code=400, detail="DATABASE_URL is not configured")

    parsed = _parse_db_url(db_url)
    filename = f"backup_{datetime.utcnow().strftime('%Y%m%d_%H%M%S')}.sql"
    filepath = BACKUP_DIR / filename

    cmd = [
        "pg_dump",
        "-h", parsed["host"],
        "-p", parsed["port"],
        "-U", parsed["user"],
        "-d", parsed["dbname"],
        "-f", str(filepath),
    ]

    try:
        subprocess.run(cmd, check=True, env=_pg_env(parsed), capture_output=True, text=True)
    except FileNotFoundError:
        raise HTTPException(status_code=400, detail="pg_dump is not installed on the server")
    except subprocess.CalledProcessError as exc:
        raise HTTPException(status_code=500, detail=(exc.stderr or exc.stdout or str(exc)).strip())

    return {
        "message": "Backup created",
        "file": filename,
        "size_bytes": filepath.stat().st_size,
    }


@router.get("/backups")
def list_backups(
    current_user=Depends(get_current_user),
):
    files = []
    for p in sorted(BACKUP_DIR.glob("*.sql"), reverse=True):
        files.append({
            "filename": p.name,
            "size_bytes": p.stat().st_size,
            "modified_at": datetime.utcfromtimestamp(p.stat().st_mtime).isoformat(),
        })
    return files


@router.get("/download")
def download_backup(
    filename: str = Query(...),
    current_user=Depends(get_current_user),
):
    path = (BACKUP_DIR / filename).resolve()
    if not path.exists() or BACKUP_DIR.resolve() not in path.parents:
        raise HTTPException(status_code=404, detail="Backup file not found")
    return FileResponse(path, filename=path.name, media_type="application/sql")


@router.post("/restore")
def restore_backup(
    filename: str = Query(...),
    current_user=Depends(get_current_user),
):
    db_url = os.getenv("DATABASE_URL", "")
    if not db_url:
        raise HTTPException(status_code=400, detail="DATABASE_URL is not configured")

    path = (BACKUP_DIR / filename).resolve()
    if not path.exists() or BACKUP_DIR.resolve() not in path.parents:
        raise HTTPException(status_code=404, detail="Backup file not found")

    parsed = _parse_db_url(db_url)
    cmd = [
        "psql",
        "-h", parsed["host"],
        "-p", parsed["port"],
        "-U", parsed["user"],
        "-d", parsed["dbname"],
        "-f", str(path),
    ]

    try:
        subprocess.run(cmd, check=True, env=_pg_env(parsed), capture_output=True, text=True)
    except FileNotFoundError:
        raise HTTPException(status_code=400, detail="psql is not installed on the server")
    except subprocess.CalledProcessError as exc:
        raise HTTPException(status_code=500, detail=(exc.stderr or exc.stdout or str(exc)).strip())

    return {"message": "Restore completed", "file": filename}


@router.post("/cleanup")
def cleanup_backups(
    keep_latest: int = Query(5, ge=1, le=100),
    current_user=Depends(get_current_user),
):
    files = sorted(BACKUP_DIR.glob("*.sql"), reverse=True)
    removed = []
    for p in files[keep_latest:]:
        removed.append(p.name)
        p.unlink(missing_ok=True)
    return {"message": "Cleanup completed", "removed_files": removed, "kept_files": [p.name for p in files[:keep_latest]]}
