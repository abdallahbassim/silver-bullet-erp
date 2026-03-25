from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from backend.audit import log_action
from backend.database import get_db
from backend.dependencies import get_current_user
from backend.models import ApprovalInboxItem, Branch, Company
from backend.schemas import ApprovalInboxItemCreate, ApprovalInboxItemUpdate

router = APIRouter(prefix="/approval-center", tags=["Approval Center"])


@router.get("/items")
def list_items(
    status: str | None = None,
    document_type: str | None = None,
    assigned_to: str | None = None,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    q = db.query(ApprovalInboxItem)
    if status:
        q = q.filter(ApprovalInboxItem.status == status)
    if document_type:
        q = q.filter(ApprovalInboxItem.document_type == document_type)
    if assigned_to:
        q = q.filter(ApprovalInboxItem.assigned_to == assigned_to)
    rows = q.order_by(ApprovalInboxItem.id.desc()).all()
    return [
        {
            "id": r.id,
            "document_type": r.document_type,
            "document_id": r.document_id,
            "document_code": r.document_code,
            "requested_by": r.requested_by,
            "assigned_to": r.assigned_to,
            "company_id": r.company_id,
            "branch_id": r.branch_id,
            "priority": r.priority,
            "status": r.status,
            "remarks": r.remarks,
            "created_at": r.created_at.isoformat() if r.created_at else None,
            "decision_at": r.decision_at.isoformat() if r.decision_at else None,
        }
        for r in rows
    ]


@router.post("/items")
def create_item(
    data: ApprovalInboxItemCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    if data.company_id and not db.query(Company).filter(Company.id == data.company_id).first():
        raise HTTPException(status_code=404, detail="Company not found")
    if data.branch_id and not db.query(Branch).filter(Branch.id == data.branch_id).first():
        raise HTTPException(status_code=404, detail="Branch not found")

    row = ApprovalInboxItem(
        document_type=data.document_type,
        document_id=data.document_id,
        document_code=data.document_code,
        requested_by=data.requested_by,
        assigned_to=data.assigned_to,
        company_id=data.company_id,
        branch_id=data.branch_id,
        priority=data.priority,
        status="pending",
        remarks=data.remarks,
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    log_action(db, getattr(current_user, "username", None), "create", "approval_inbox_item", row.id, row.document_type)
    db.commit()
    return {"message": "Approval item created", "id": row.id}


@router.post("/items/{item_id}/update")
def update_item(
    item_id: int,
    data: ApprovalInboxItemUpdate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    row = db.query(ApprovalInboxItem).filter(ApprovalInboxItem.id == item_id).first()
    if not row:
        raise HTTPException(status_code=404, detail="Approval item not found")
    payload = data.model_dump(exclude_unset=True)
    for key, value in payload.items():
        setattr(row, key, value)
    if payload.get("status") in {"approved", "rejected"}:
        row.decision_at = datetime.utcnow()
    db.commit()
    log_action(db, getattr(current_user, "username", None), "update", "approval_inbox_item", row.id, row.status)
    db.commit()
    return {"message": "Approval item updated", "id": row.id}


@router.get("/summary")
def summary(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    rows = db.query(ApprovalInboxItem).all()
    return {
        "items_count": len(rows),
        "pending_count": sum(1 for r in rows if r.status == "pending"),
        "approved_count": sum(1 for r in rows if r.status == "approved"),
        "rejected_count": sum(1 for r in rows if r.status == "rejected"),
        "urgent_count": sum(1 for r in rows if r.priority == "urgent"),
        "purchase_count": sum(1 for r in rows if r.document_type == "purchase"),
        "expense_count": sum(1 for r in rows if r.document_type == "expense"),
        "return_count": sum(1 for r in rows if r.document_type == "return"),
        "service_order_count": sum(1 for r in rows if r.document_type == "service_order"),
    }
