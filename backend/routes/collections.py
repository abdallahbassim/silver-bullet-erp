from datetime import datetime
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from backend.database import get_db
from backend.dependencies import get_current_user
from backend.models import Sale, Customer

router = APIRouter(prefix="/collections", tags=["Collections"])


def _age_bucket(days):
    if days <= 30: return "0-30"
    if days <= 60: return "31-60"
    if days <= 90: return "61-90"
    return "90+"


@router.get("/receivables")
def receivables(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    sales = db.query(Sale).all()
    result = []

    for s in sales:
        total = float(getattr(s, "total_amount", getattr(s, "total", 0)) or 0)
        paid = float(getattr(s, "paid_amount", 0) or 0)
        balance = total - paid

        if balance <= 0:
            continue

        created = getattr(s, "created_at", None)
        days = (datetime.utcnow() - created).days if created else 0

        result.append({
            "sale_id": s.id,
            "customer_id": getattr(s, "customer_id", None),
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
    rows = receivables(db, current_user)
    return {
        "total_receivables": round(sum(r["balance"] for r in rows), 2),
        "count": len(rows),
        "bucket_0_30": sum(r["balance"] for r in rows if r["age_bucket"] == "0-30"),
        "bucket_31_60": sum(r["balance"] for r in rows if r["age_bucket"] == "31-60"),
        "bucket_61_90": sum(r["balance"] for r in rows if r["age_bucket"] == "61-90"),
        "bucket_90_plus": sum(r["balance"] for r in rows if r["age_bucket"] == "90+"),
    }
