import json
import os
import tempfile
import zipfile
from datetime import datetime
from io import BytesIO
from pathlib import Path

import pandas as pd
import requests
from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse
from google.oauth2 import service_account
from googleapiclient.discovery import build
from googleapiclient.http import MediaFileUpload
from sqlalchemy.orm import Session

from backend.database import get_db
from backend.dependencies import get_current_user, require_roles
from backend.models import (
    CompanySetting,
    Customer,
    Employee,
    Expense,
    Payroll,
    Product,
    Purchase,
    PurchaseItem,
    Role,
    Sale,
    SaleItem,
    Stock,
    Supplier,
    User,
    Warehouse,
)

router = APIRouter(prefix="/backup", tags=["Backup"])


def _model_rows(db: Session):
    return {
        "products": db.query(Product).all(),
        "warehouses": db.query(Warehouse).all(),
        "stock": db.query(Stock).all(),
        "roles": db.query(Role).all(),
        "users": db.query(User).all(),
        "company_settings": db.query(CompanySetting).all(),
        "customers": db.query(Customer).all(),
        "suppliers": db.query(Supplier).all(),
        "sales": db.query(Sale).all(),
        "sale_items": db.query(SaleItem).all(),
        "purchases": db.query(Purchase).all(),
        "purchase_items": db.query(PurchaseItem).all(),
        "expenses": db.query(Expense).all(),
        "employees": db.query(Employee).all(),
        "payroll": db.query(Payroll).all(),
    }


def _serialize_rows(rows):
    output = []
    for row in rows:
        data = {}
        for key, value in row.__dict__.items():
            if key.startswith("_"):
                continue
            if hasattr(value, "isoformat"):
                data[key] = value.isoformat()
            else:
                data[key] = value
        output.append(data)
    return output


def _build_backup_zip(db: Session) -> tuple[BytesIO, str]:
    timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
    filename = f"erp_backup_{timestamp}.zip"
    raw = BytesIO()

    rows = _model_rows(db)

    with zipfile.ZipFile(raw, "w", zipfile.ZIP_DEFLATED) as zf:
        # JSON dump
        dump = {name: _serialize_rows(items) for name, items in rows.items()}
        zf.writestr("backup/data.json", json.dumps(dump, ensure_ascii=False, indent=2))

        # Excel workbook with one sheet per table
        excel_io = BytesIO()
        with pd.ExcelWriter(excel_io, engine="openpyxl") as writer:
            for name, items in rows.items():
                df = pd.DataFrame(_serialize_rows(items))
                if df.empty:
                    df = pd.DataFrame(columns=["empty"])
                df.to_excel(writer, sheet_name=name[:31], index=False)
        excel_io.seek(0)
        zf.writestr("backup/data.xlsx", excel_io.read())

        # simple metadata
        metadata = {
            "created_at": datetime.now().isoformat(),
            "tables": list(rows.keys()),
            "note": "Offline backup includes JSON and Excel workbook.",
        }
        zf.writestr("backup/metadata.json", json.dumps(metadata, ensure_ascii=False, indent=2))

    raw.seek(0)
    return raw, filename


@router.get("/offline")
def offline_backup(
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("Admin")),
):
    raw, filename = _build_backup_zip(db)
    return StreamingResponse(
        raw,
        media_type="application/zip",
        headers={"Content-Disposition": f"attachment; filename={filename}"},
    )


@router.post("/onedrive")
def backup_to_onedrive(
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("Admin")),
):
    access_token = os.getenv("ONEDRIVE_ACCESS_TOKEN")
    target_folder = os.getenv("ONEDRIVE_FOLDER", "ERPBackups")

    if not access_token:
        raise HTTPException(
            status_code=400,
            detail="Missing ONEDRIVE_ACCESS_TOKEN environment variable",
        )

    raw, filename = _build_backup_zip(db)
    content = raw.getvalue()

    # Create an upload path in App Folder/root folder style
    upload_url = f"https://graph.microsoft.com/v1.0/me/drive/root:/{target_folder}/{filename}:/content"
    response = requests.put(
        upload_url,
        headers={
            "Authorization": f"Bearer {access_token}",
            "Content-Type": "application/zip",
        },
        data=content,
        timeout=120,
    )

    if response.status_code not in (200, 201):
        raise HTTPException(status_code=500, detail=f"OneDrive upload failed: {response.text}")

    return {"message": "Backup uploaded to OneDrive", "file_name": filename}


@router.post("/gdrive")
def backup_to_gdrive(
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("Admin")),
):
    service_account_file = os.getenv("GDRIVE_SERVICE_ACCOUNT_FILE")
    folder_id = os.getenv("GDRIVE_FOLDER_ID")

    if not service_account_file or not folder_id:
        raise HTTPException(
            status_code=400,
            detail="Missing GDRIVE_SERVICE_ACCOUNT_FILE or GDRIVE_FOLDER_ID environment variable",
        )

    raw, filename = _build_backup_zip(db)

    with tempfile.TemporaryDirectory() as tmpdir:
        filepath = Path(tmpdir) / filename
        filepath.write_bytes(raw.getvalue())

        creds = service_account.Credentials.from_service_account_file(
            service_account_file,
            scopes=["https://www.googleapis.com/auth/drive.file"],
        )
        service = build("drive", "v3", credentials=creds)
        file_metadata = {"name": filename, "parents": [folder_id]}
        media = MediaFileUpload(str(filepath), mimetype="application/zip")

        created = service.files().create(
            body=file_metadata,
            media_body=media,
            fields="id,name",
        ).execute()

    return {
        "message": "Backup uploaded to Google Drive",
        "file_name": created.get("name"),
        "file_id": created.get("id"),
    }
