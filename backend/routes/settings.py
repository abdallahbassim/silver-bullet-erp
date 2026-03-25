import shutil
from pathlib import Path

from fastapi import APIRouter, Depends, File, Form, UploadFile
from sqlalchemy.orm import Session

from backend.database import get_db
from backend.dependencies import require_roles
from backend.models import CompanySetting
from backend.schemas import CompanySettingResponse

router = APIRouter(prefix="/settings", tags=["Settings"])

UPLOAD_DIR = Path("uploads")
UPLOAD_DIR.mkdir(exist_ok=True)


@router.post("/company", response_model=CompanySettingResponse)
def save_company_settings(
    company_name_en: str = Form(...),
    company_name_ar: str = Form(...),
    default_language: str = Form("en"),
    currency_code: str = Form("EGP"),
    timezone: str = Form("Africa/Cairo"),
    invoice_primary_color: str = Form("#111827"),
    invoice_secondary_color: str = Form("#6b7280"),
    invoice_footer_text: str = Form(""),
    logo: UploadFile | None = File(None),
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("Admin", "Manager")),
):
    settings = db.query(CompanySetting).first()

    logo_path = None
    if logo:
        filename = f"company_logo_{logo.filename}"
        file_path = UPLOAD_DIR / filename
        with open(file_path, "wb") as buffer:
            shutil.copyfileobj(logo.file, buffer)
        logo_path = f"/uploads/{filename}"

    if settings:
        settings.company_name_en = company_name_en
        settings.company_name_ar = company_name_ar
        settings.default_language = default_language
        settings.currency_code = currency_code
        settings.timezone = timezone
        settings.invoice_primary_color = invoice_primary_color
        settings.invoice_secondary_color = invoice_secondary_color
        settings.invoice_footer_text = invoice_footer_text
        if logo_path:
            settings.logo_path = logo_path
    else:
        settings = CompanySetting(
            company_name_en=company_name_en,
            company_name_ar=company_name_ar,
            default_language=default_language,
            currency_code=currency_code,
            timezone=timezone,
            invoice_primary_color=invoice_primary_color,
            invoice_secondary_color=invoice_secondary_color,
            invoice_footer_text=invoice_footer_text,
            logo_path=logo_path,
        )
        db.add(settings)

    db.commit()
    db.refresh(settings)
    return settings


@router.get("/company", response_model=CompanySettingResponse | None)
def get_company_settings(db: Session = Depends(get_db)):
    return db.query(CompanySetting).first()
