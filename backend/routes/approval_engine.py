from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from backend.audit import log_action
from backend.database import get_db
from backend.dependencies import get_current_user
from backend.models import ApprovalRequest
from backend.schemas import ApprovalDecision, ApprovalRequestCreate

router = APIRouter(prefix="/approval-engine", tags=["Approval Engine"])


def _role_name(user):
    role = getattr(user, "role", None)
    if isinstance(role, str):
        return role
    return getattr(role, "name", None) or getattr(user, "role_name", None) or ""


def _can_approve(user):
    return _role_name(user) in {"Admin", "Manager", "Inventory", "Warehouse", "Finance"}


@router.get("/")
def list_approvals(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    rows = db.query(ApprovalRequest).order_by(ApprovalRequest.id.desc()).all()
    return [
        {
            "id": x.id,
            "approval_type": x.approval_type,
            "reference_type": x.reference_type,
            "reference_id": x.reference_id,
            "requested_by_user_id": x.requested_by_user_id,
            "approved_by_user_id": x.approved_by_user_id,
            "status": x.status,
            "level_required": x.level_required,
            "current_level": x.current_level,
            "title": x.title,
            "notes": x.notes,
            "created_at": x.created_at.isoformat() if x.created_at else None,
            "approved_at": x.approved_at.isoformat() if x.approved_at else None,
        }
        for x in rows
    ]


@router.get("/inbox")
def approval_inbox(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    rows = (
        db.query(ApprovalRequest)
        .filter(ApprovalRequest.status == "pending")
        .order_by(ApprovalRequest.id.desc())
        .all()
    )
    return [
        {
            "id": x.id,
            "approval_type": x.approval_type,
            "title": x.title,
            "notes": x.notes,
            "current_level": x.current_level,
            "level_required": x.level_required,
            "created_at": x.created_at.isoformat() if x.created_at else None,
        }
        for x in rows
    ]


@router.post("/")
def create_approval(
    data: ApprovalRequestCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    row = ApprovalRequest(
        approval_type=data.approval_type,
        reference_type=data.reference_type,
        reference_id=data.reference_id,
        requested_by_user_id=getattr(current_user, "id", None),
        status="pending",
        level_required=max(1, int(data.level_required or 1)),
        current_level=1,
        title=data.title,
        notes=data.notes,
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    log_action(db, getattr(current_user, "username", None), "create", "approval_request", row.id, row.approval_type)
    db.commit()
    return {"message": "Approval request created", "id": row.id}


@router.post("/{approval_id}/approve")
def approve_request(
    approval_id: int,
    data: ApprovalDecision | None = None,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    if not _can_approve(current_user):
        raise HTTPException(status_code=403, detail="You do not have permission to approve")

    row = db.query(ApprovalRequest).filter(ApprovalRequest.id == approval_id).first()
    if not row:
        raise HTTPException(status_code=404, detail="Approval request not found")
    if row.status != "pending":
        raise HTTPException(status_code=400, detail="Approval request is not pending")

    if row.current_level < row.level_required:
        row.current_level += 1
        row.notes = (row.notes or "") + f" | advanced by {getattr(current_user, 'username', 'system')}"
        db.commit()
        return {"message": "Approval advanced to next level", "id": row.id, "current_level": row.current_level}

    row.status = "approved"
    row.approved_by_user_id = getattr(current_user, "id", None)
    row.approved_at = datetime.utcnow()
    if data and data.notes:
        row.notes = ((row.notes or "") + " | " + data.notes).strip(" |")
    db.commit()
    log_action(db, getattr(current_user, "username", None), "approve", "approval_request", row.id, row.approval_type)
    db.commit()
    return {"message": "Approval request approved", "id": row.id}


@router.post("/{approval_id}/reject")
def reject_request(
    approval_id: int,
    data: ApprovalDecision | None = None,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    if not _can_approve(current_user):
        raise HTTPException(status_code=403, detail="You do not have permission to reject")

    row = db.query(ApprovalRequest).filter(ApprovalRequest.id == approval_id).first()
    if not row:
        raise HTTPException(status_code=404, detail="Approval request not found")
    if row.status != "pending":
        raise HTTPException(status_code=400, detail="Approval request is not pending")

    row.status = "rejected"
    row.approved_by_user_id = getattr(current_user, "id", None)
    row.approved_at = datetime.utcnow()
    if data and data.notes:
        row.notes = ((row.notes or "") + " | " + data.notes).strip(" |")
    db.commit()
    log_action(db, getattr(current_user, "username", None), "reject", "approval_request", row.id, row.approval_type)
    db.commit()
    return {"message": "Approval request rejected", "id": row.id}
