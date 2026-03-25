from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from backend.audit import log_action
from backend.database import get_db
from backend.dependencies import get_current_user
from backend.models import Branch, Company, SalesTarget, User
from backend.schemas import SalesTargetCreate, SalesTargetUpdate

router = APIRouter(prefix="/sales-targets", tags=["Sales Targets"])


@router.get("/")
def list_sales_targets(
    status: str | None = None,
    period_label: str | None = None,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    q = db.query(SalesTarget)
    if status:
        q = q.filter(SalesTarget.status == status)
    if period_label:
        q = q.filter(SalesTarget.period_label == period_label)
    rows = q.order_by(SalesTarget.id.desc()).all()
    return [
        {
            "id": r.id,
            "target_name": r.target_name,
            "company_id": r.company_id,
            "branch_id": r.branch_id,
            "user_id": r.user_id,
            "target_period": r.target_period,
            "period_label": r.period_label,
            "target_amount": float(r.target_amount or 0),
            "achieved_amount": float(r.achieved_amount or 0),
            "achievement_percent": round((float(r.achieved_amount or 0) / float(r.target_amount or 1)) * 100, 2) if float(r.target_amount or 0) > 0 else 0,
            "status": r.status,
            "notes": r.notes,
            "created_at": r.created_at.isoformat() if r.created_at else None,
        }
        for r in rows
    ]


@router.post("/")
def create_sales_target(
    data: SalesTargetCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    if data.company_id and not db.query(Company).filter(Company.id == data.company_id).first():
        raise HTTPException(status_code=404, detail="Company not found")
    if data.branch_id and not db.query(Branch).filter(Branch.id == data.branch_id).first():
        raise HTTPException(status_code=404, detail="Branch not found")
    if data.user_id and not db.query(User).filter(User.id == data.user_id).first():
        raise HTTPException(status_code=404, detail="User not found")

    row = SalesTarget(
        target_name=data.target_name,
        company_id=data.company_id,
        branch_id=data.branch_id,
        user_id=data.user_id,
        target_period=data.target_period,
        period_label=data.period_label,
        target_amount=float(data.target_amount or 0),
        achieved_amount=0,
        status="open",
        notes=data.notes,
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    log_action(db, getattr(current_user, "username", None), "create", "sales_target", row.id, row.target_name)
    db.commit()
    return {"message": "Sales target created", "id": row.id}


@router.post("/{target_id}/update")
def update_sales_target(
    target_id: int,
    data: SalesTargetUpdate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    row = db.query(SalesTarget).filter(SalesTarget.id == target_id).first()
    if not row:
        raise HTTPException(status_code=404, detail="Sales target not found")

    payload = data.model_dump(exclude_unset=True)
    for key, value in payload.items():
        setattr(row, key, value)

    if "status" not in payload:
        if float(row.target_amount or 0) > 0 and float(row.achieved_amount or 0) >= float(row.target_amount or 0):
            row.status = "achieved"

    db.commit()
    log_action(db, getattr(current_user, "username", None), "update", "sales_target", row.id, row.status)
    db.commit()
    return {"message": "Sales target updated", "id": row.id}


@router.get("/summary")
def sales_target_summary(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    rows = db.query(SalesTarget).all()
    return {
        "targets_count": len(rows),
        "open_count": sum(1 for r in rows if r.status == "open"),
        "achieved_count": sum(1 for r in rows if r.status == "achieved"),
        "missed_count": sum(1 for r in rows if r.status == "missed"),
        "closed_count": sum(1 for r in rows if r.status == "closed"),
        "target_total": sum(float(r.target_amount or 0) for r in rows),
        "achieved_total": sum(float(r.achieved_amount or 0) for r in rows),
        "overall_percent": round(
            (sum(float(r.achieved_amount or 0) for r in rows) / sum(float(r.target_amount or 0) for r in rows)) * 100, 2
        ) if sum(float(r.target_amount or 0) for r in rows) > 0 else 0,
    }
