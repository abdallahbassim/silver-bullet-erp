from datetime import datetime, timedelta

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from backend.database import get_db
from backend.dependencies import get_current_user
from backend.models import Customer, CustomerFollowUp
from backend.schemas import CustomerFollowUpCreate, CustomerFollowUpUpdate

router = APIRouter(prefix="/crm-followups", tags=["CRM Followups"])


@router.get("/")
def list_followups(
    status: str | None = None,
    customer_id: int | None = None,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    q = db.query(CustomerFollowUp)
    if status:
        q = q.filter(CustomerFollowUp.status == status)
    if customer_id is not None:
        q = q.filter(CustomerFollowUp.customer_id == customer_id)
    rows = q.order_by(CustomerFollowUp.id.desc()).all()
    return [
        {
            "id": r.id,
            "customer_id": r.customer_id,
            "title": r.title,
            "note": r.note,
            "status": r.status,
            "priority": r.priority,
            "followup_date": r.followup_date.isoformat() if r.followup_date else None,
            "created_by_user_id": r.created_by_user_id,
            "created_at": r.created_at.isoformat() if r.created_at else None,
        }
        for r in rows
    ]


@router.post("/")
def create_followup(
    data: CustomerFollowUpCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    customer = db.query(Customer).filter(Customer.id == data.customer_id).first()
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")
    row = CustomerFollowUp(
        customer_id=data.customer_id,
        title=data.title,
        note=data.note,
        status=data.status,
        priority=data.priority,
        followup_date=data.followup_date,
        created_by_user_id=getattr(current_user, "id", None),
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    return {"message": "Follow-up created", "id": row.id}


@router.post("/{followup_id}/update")
def update_followup(
    followup_id: int,
    data: CustomerFollowUpUpdate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    row = db.query(CustomerFollowUp).filter(CustomerFollowUp.id == followup_id).first()
    if not row:
        raise HTTPException(status_code=404, detail="Follow-up not found")
    payload = data.model_dump(exclude_unset=True)
    for key, value in payload.items():
        setattr(row, key, value)
    db.commit()
    return {"message": "Follow-up updated", "id": row.id}


@router.get("/summary")
def followup_summary(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    rows = db.query(CustomerFollowUp).all()
    now = datetime.utcnow()
    overdue = 0
    due_today = 0
    open_count = 0
    done_count = 0
    lost_count = 0
    high_priority = 0

    for r in rows:
        if r.status == "open":
            open_count += 1
        elif r.status == "done":
            done_count += 1
        elif r.status == "lost":
            lost_count += 1

        if r.priority == "high":
            high_priority += 1

        if r.followup_date:
            if r.followup_date.date() == now.date():
                due_today += 1
            elif r.followup_date < now and r.status == "open":
                overdue += 1

    return {
        "open_count": open_count,
        "done_count": done_count,
        "lost_count": lost_count,
        "overdue_count": overdue,
        "due_today_count": due_today,
        "high_priority_count": high_priority,
    }
