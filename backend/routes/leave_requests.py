from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from backend.audit import log_action
from backend.database import get_db
from backend.dependencies import get_current_user
from backend.models import ApprovalRequest, EmployeeMaster, LeaveRequest
from backend.schemas import LeaveRequestCreate, LeaveRequestUpdate

router = APIRouter(prefix="/leave-requests", tags=["Leave Requests"])


def _calc_days(start_date, end_date):
    delta = end_date.date() - start_date.date()
    return max(delta.days + 1, 1)


@router.get("/")
def list_leave_requests(
    status: str | None = None,
    employee_id: int | None = None,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    q = db.query(LeaveRequest)
    if status:
        q = q.filter(LeaveRequest.status == status)
    if employee_id is not None:
        q = q.filter(LeaveRequest.employee_id == employee_id)
    rows = q.order_by(LeaveRequest.id.desc()).all()
    return [
        {
            "id": r.id,
            "employee_id": r.employee_id,
            "leave_type": r.leave_type,
            "start_date": r.start_date.isoformat() if r.start_date else None,
            "end_date": r.end_date.isoformat() if r.end_date else None,
            "days_count": r.days_count,
            "reason": r.reason,
            "status": r.status,
            "requested_by_user_id": r.requested_by_user_id,
            "approved_by_user_id": r.approved_by_user_id,
            "created_at": r.created_at.isoformat() if r.created_at else None,
            "approved_at": r.approved_at.isoformat() if r.approved_at else None,
        }
        for r in rows
    ]


@router.post("/")
def create_leave_request(
    data: LeaveRequestCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    employee = db.query(EmployeeMaster).filter(EmployeeMaster.id == data.employee_id).first()
    if not employee:
        raise HTTPException(status_code=404, detail="Employee not found")
    if data.end_date < data.start_date:
        raise HTTPException(status_code=400, detail="end_date must be after start_date")

    row = LeaveRequest(
        employee_id=data.employee_id,
        leave_type=data.leave_type,
        start_date=data.start_date,
        end_date=data.end_date,
        days_count=_calc_days(data.start_date, data.end_date),
        reason=data.reason,
        status="draft",
        requested_by_user_id=getattr(current_user, "id", None),
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    log_action(db, getattr(current_user, "username", None), "create", "leave_request", row.id, row.leave_type)
    db.commit()
    return {"message": "Leave request created", "id": row.id}


@router.post("/{leave_id}/update")
def update_leave_request(
    leave_id: int,
    data: LeaveRequestUpdate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    row = db.query(LeaveRequest).filter(LeaveRequest.id == leave_id).first()
    if not row:
        raise HTTPException(status_code=404, detail="Leave request not found")

    payload = data.model_dump(exclude_unset=True)
    for key, value in payload.items():
        setattr(row, key, value)

    if ("start_date" in payload or "end_date" in payload) and row.start_date and row.end_date:
        if row.end_date < row.start_date:
            raise HTTPException(status_code=400, detail="end_date must be after start_date")
        row.days_count = _calc_days(row.start_date, row.end_date)

    db.commit()
    log_action(db, getattr(current_user, "username", None), "update", "leave_request", row.id, row.status)
    db.commit()
    return {"message": "Leave request updated", "id": row.id}


@router.post("/{leave_id}/submit")
def submit_leave_request(
    leave_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    row = db.query(LeaveRequest).filter(LeaveRequest.id == leave_id).first()
    if not row:
        raise HTTPException(status_code=404, detail="Leave request not found")
    row.status = "submitted"
    db.commit()

    approval = ApprovalRequest(
        approval_type="leave_request",
        reference_type="leave_request",
        reference_id=row.id,
        requested_by_user_id=getattr(current_user, "id", None),
        status="pending",
        level_required=1,
        current_level=1,
        title=f"Leave request #{row.id}",
        notes=row.reason,
    )
    db.add(approval)
    db.commit()

    log_action(db, getattr(current_user, "username", None), "submit", "leave_request", row.id, row.status)
    db.commit()
    return {"message": "Leave request submitted", "id": row.id}


@router.post("/{leave_id}/approve")
def approve_leave_request(
    leave_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    row = db.query(LeaveRequest).filter(LeaveRequest.id == leave_id).first()
    if not row:
        raise HTTPException(status_code=404, detail="Leave request not found")
    row.status = "approved"
    row.approved_by_user_id = getattr(current_user, "id", None)
    row.approved_at = datetime.utcnow()
    db.commit()
    log_action(db, getattr(current_user, "username", None), "approve", "leave_request", row.id, row.leave_type)
    db.commit()
    return {"message": "Leave request approved", "id": row.id}


@router.post("/{leave_id}/reject")
def reject_leave_request(
    leave_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    row = db.query(LeaveRequest).filter(LeaveRequest.id == leave_id).first()
    if not row:
        raise HTTPException(status_code=404, detail="Leave request not found")
    row.status = "rejected"
    row.approved_by_user_id = getattr(current_user, "id", None)
    row.approved_at = datetime.utcnow()
    db.commit()
    log_action(db, getattr(current_user, "username", None), "reject", "leave_request", row.id, row.leave_type)
    db.commit()
    return {"message": "Leave request rejected", "id": row.id}


@router.get("/summary")
def leave_summary(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    rows = db.query(LeaveRequest).all()
    return {
        "total_requests": len(rows),
        "draft_count": sum(1 for r in rows if r.status == "draft"),
        "submitted_count": sum(1 for r in rows if r.status == "submitted"),
        "approved_count": sum(1 for r in rows if r.status == "approved"),
        "rejected_count": sum(1 for r in rows if r.status == "rejected"),
        "annual_count": sum(1 for r in rows if r.leave_type == "annual"),
        "sick_count": sum(1 for r in rows if r.leave_type == "sick"),
    }
