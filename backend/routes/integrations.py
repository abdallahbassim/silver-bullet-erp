from datetime import datetime
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from backend.database import get_db
from backend.dependencies import get_current_user, require_roles

router = APIRouter(prefix="/integrations", tags=["Integrations"])


@router.get("/status")
def integrations_status(
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("Admin", "Manager")),
):
    return {
        "onedrive_backup_configured": False,
        "gdrive_backup_configured": False,
        "email_notifications_configured": False,
        "whatsapp_notifications_configured": False,
        "payment_gateway_configured": False,
        "last_checked_at": datetime.utcnow().isoformat(),
    }


@router.get("/backup-scheduler")
def backup_scheduler_status(
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("Admin", "Manager")),
):
    return {
        "enabled": False,
        "frequency": "daily",
        "target": "local_only",
        "next_recommended_run": "Set using system cron or task scheduler",
    }


@router.get("/notifications/templates")
def notification_templates(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    return {
        "sale_created": "A new sale has been created.",
        "low_stock_alert": "One or more products are low in stock.",
        "backup_completed": "ERP backup completed successfully.",
        "payment_received": "A payment has been recorded.",
    }


@router.get("/excel-validation-help")
def excel_validation_help(
    module: str = Query(default="products"),
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    rules = {
        "products": [
            "part_number is required",
            "name is required",
            "part_number must be unique",
            "barcode should be unique when provided",
            "qr_code should be unique when provided",
            "purchase_price and sale_price should be numeric",
        ],
        "customers": [
            "name is required",
            "email should be valid if provided",
        ],
        "suppliers": [
            "name is required",
            "email should be valid if provided",
        ],
    }
    return {"module": module, "rules": rules.get(module, [])}
