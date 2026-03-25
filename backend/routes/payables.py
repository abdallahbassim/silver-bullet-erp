from datetime import datetime
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from backend.database import get_db
from backend.dependencies import get_current_user
from backend.models import Purchase

router = APIRouter(prefix="/payables", tags=["Payables"])


def _age_bucket(days):
    if days <= 30: return "0-30"
    if days <= 60: return "31-60"
    if days <= 90: return "61-90"
    return "90+"


@router.get("/items")
def payable_items(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    purchases = db.query(Purchase).all()
    result = []

    for p in purchases:
        total = float(getattr(p, "total_amount", getattr(p, "total", 0)) or 0)
        paid = float(getattr(p, "paid_amount", 0) or 0)
        balance = total - paid

        if balance <= 0:
            continue

        created = getattr(p, "created_at", None)
        days = (datetime.utcnow() - created).days if created else 0

        result.append({
            "purchase_id": p.id,
            "supplier_id": getattr(p, "supplier_id", None),
            "total": total,
            "paid": paid,
            "balance": balance,
            "age_days": days,
            "age_bucket": _age_bucket(days),
        })

    return result


@router.get("/summary")
def summary(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    rows = payable_items(db, current_user)
    return {
        "total_payables": round(sum(r["balance"] for r in rows), 2),
        "count": len(rows),
        "bucket_0_30": round(sum(r["balance"] for r in rows if r["age_bucket"] == "0-30"), 2),
        "bucket_31_60": round(sum(r["balance"] for r in rows if r["age_bucket"] == "31-60"), 2),
        "bucket_61_90": round(sum(r["balance"] for r in rows if r["age_bucket"] == "61-90"), 2),
        "bucket_90_plus": round(sum(r["balance"] for r in rows if r["age_bucket"] == "90+"), 2),
    }
