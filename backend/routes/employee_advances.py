from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from backend.audit import log_action
from backend.database import get_db
from backend.dependencies import get_current_user
from backend.models import ApprovalRequest, EmployeeAdvance, EmployeeAdvanceDeduction, EmployeeMaster
from backend.schemas import EmployeeAdvanceCreate, EmployeeAdvanceUpdate

router = APIRouter(prefix="/employee-advances", tags=["Employee Advances"])


def _monthly_installment(amount: float, count: int):
    count = max(int(count or 1), 1)
    return round(float(amount or 0) / count, 2)


@router.get("/")
def list_advances(
    employee_id: int | None = None,
    status: str | None = None,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    q = db.query(EmployeeAdvance)
    if employee_id is not None:
        q = q.filter(EmployeeAdvance.employee_id == employee_id)
    if status:
        q = q.filter(EmployeeAdvance.status == status)
    rows = q.order_by(EmployeeAdvance.id.desc()).all()
    return [
        {
            "id": r.id,
            "employee_id": r.employee_id,
            "advance_type": r.advance_type,
            "amount": float(r.amount or 0),
            "installment_count": int(r.installment_count or 0),
            "monthly_installment": float(r.monthly_installment or 0),
            "remaining_amount": float(r.remaining_amount or 0),
            "start_period": r.start_period,
            "status": r.status,
            "notes": r.notes,
            "requested_by_user_id": r.requested_by_user_id,
            "approved_by_user_id": r.approved_by_user_id,
            "created_at": r.created_at.isoformat() if r.created_at else None,
            "approved_at": r.approved_at.isoformat() if r.approved_at else None,
        }
        for r in rows
    ]


@router.post("/")
def create_advance(
    data: EmployeeAdvanceCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    employee = db.query(EmployeeMaster).filter(EmployeeMaster.id == data.employee_id).first()
    if not employee:
        raise HTTPException(status_code=404, detail="Employee not found")
    if float(data.amount or 0) <= 0:
        raise HTTPException(status_code=400, detail="amount must be greater than 0")
    if int(data.installment_count or 0) <= 0:
        raise HTTPException(status_code=400, detail="installment_count must be greater than 0")

    row = EmployeeAdvance(
        employee_id=data.employee_id,
        advance_type=data.advance_type,
        amount=float(data.amount),
        installment_count=int(data.installment_count),
        monthly_installment=_monthly_installment(data.amount, data.installment_count),
        remaining_amount=float(data.amount),
        start_period=data.start_period,
        status="draft",
        notes=data.notes,
        requested_by_user_id=getattr(current_user, "id", None),
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    log_action(db, getattr(current_user, "username", None), "create", "employee_advance", row.id, row.advance_type)
    db.commit()
    return {"message": "Employee advance created", "id": row.id}


@router.post("/{advance_id}/update")
def update_advance(
    advance_id: int,
    data: EmployeeAdvanceUpdate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    row = db.query(EmployeeAdvance).filter(EmployeeAdvance.id == advance_id).first()
    if not row:
        raise HTTPException(status_code=404, detail="Employee advance not found")

    payload = data.model_dump(exclude_unset=True)
    for key, value in payload.items():
        setattr(row, key, value)

    db.commit()
    log_action(db, getattr(current_user, "username", None), "update", "employee_advance", row.id, row.status)
    db.commit()
    return {"message": "Employee advance updated", "id": row.id}


@router.post("/{advance_id}/submit")
def submit_advance(
    advance_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    row = db.query(EmployeeAdvance).filter(EmployeeAdvance.id == advance_id).first()
    if not row:
        raise HTTPException(status_code=404, detail="Employee advance not found")
    row.status = "submitted"
    db.commit()

    approval = ApprovalRequest(
        approval_type="employee_advance",
        reference_type="employee_advance",
        reference_id=row.id,
        requested_by_user_id=getattr(current_user, "id", None),
        status="pending",
        level_required=1,
        current_level=1,
        title=f"Employee {row.advance_type} #{row.id}",
        notes=row.notes,
    )
    db.add(approval)
    db.commit()

    log_action(db, getattr(current_user, "username", None), "submit", "employee_advance", row.id, row.advance_type)
    db.commit()
    return {"message": "Employee advance submitted", "id": row.id}


@router.post("/{advance_id}/approve")
def approve_advance(
    advance_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    row = db.query(EmployeeAdvance).filter(EmployeeAdvance.id == advance_id).first()
    if not row:
        raise HTTPException(status_code=404, detail="Employee advance not found")
    row.status = "active"
    row.approved_by_user_id = getattr(current_user, "id", None)
    row.approved_at = datetime.utcnow()
    db.commit()
    log_action(db, getattr(current_user, "username", None), "approve", "employee_advance", row.id, row.advance_type)
    db.commit()
    return {"message": "Employee advance approved", "id": row.id}


@router.post("/{advance_id}/reject")
def reject_advance(
    advance_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    row = db.query(EmployeeAdvance).filter(EmployeeAdvance.id == advance_id).first()
    if not row:
        raise HTTPException(status_code=404, detail="Employee advance not found")
    row.status = "rejected"
    row.approved_by_user_id = getattr(current_user, "id", None)
    row.approved_at = datetime.utcnow()
    db.commit()
    log_action(db, getattr(current_user, "username", None), "reject", "employee_advance", row.id, row.advance_type)
    db.commit()
    return {"message": "Employee advance rejected", "id": row.id}


@router.get("/deductions")
def list_deductions(
    advance_id: int | None = None,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    q = db.query(EmployeeAdvanceDeduction)
    if advance_id is not None:
        q = q.filter(EmployeeAdvanceDeduction.advance_id == advance_id)
    rows = q.order_by(EmployeeAdvanceDeduction.id.desc()).all()
    return [
        {
            "id": r.id,
            "advance_id": r.advance_id,
            "period_label": r.period_label,
            "deduction_amount": float(r.deduction_amount or 0),
            "remaining_amount": float(r.remaining_amount or 0),
            "created_at": r.created_at.isoformat() if r.created_at else None,
        }
        for r in rows
    ]


@router.post("/{advance_id}/post-deduction")
def post_deduction(
    advance_id: int,
    payload: dict,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    row = db.query(EmployeeAdvance).filter(EmployeeAdvance.id == advance_id).first()
    if not row:
        raise HTTPException(status_code=404, detail="Employee advance not found")
    if row.status != "active":
        raise HTTPException(status_code=400, detail="Only active advances can be deducted")
    if float(row.remaining_amount or 0) <= 0:
        raise HTTPException(status_code=400, detail="No remaining amount to deduct")

    period_label = payload.get("period_label") or datetime.utcnow().strftime("%Y-%m")
    deduction_amount = float(payload.get("deduction_amount") or row.monthly_installment or 0)
    if deduction_amount <= 0:
        raise HTTPException(status_code=400, detail="deduction_amount must be greater than 0")

    if deduction_amount > float(row.remaining_amount or 0):
        deduction_amount = float(row.remaining_amount or 0)

    remaining = round(float(row.remaining_amount or 0) - deduction_amount, 2)
    deduction = EmployeeAdvanceDeduction(
        advance_id=row.id,
        period_label=period_label,
        deduction_amount=deduction_amount,
        remaining_amount=remaining,
    )
    db.add(deduction)
    row.remaining_amount = remaining
    if remaining <= 0:
        row.status = "closed"
    db.commit()
    log_action(db, getattr(current_user, "username", None), "deduct", "employee_advance", row.id, period_label)
    db.commit()
    return {"message": "Deduction posted", "advance_id": row.id, "remaining_amount": remaining}


@router.get("/summary")
def advance_summary(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    rows = db.query(EmployeeAdvance).all()
    return {
        "total_requests": len(rows),
        "active_count": sum(1 for r in rows if r.status == "active"),
        "closed_count": sum(1 for r in rows if r.status == "closed"),
        "rejected_count": sum(1 for r in rows if r.status == "rejected"),
        "total_amount": sum(float(r.amount or 0) for r in rows),
        "remaining_total": sum(float(r.remaining_amount or 0) for r in rows if r.status in {"active", "submitted", "approved", "draft"}),
        "loan_count": sum(1 for r in rows if r.advance_type == "loan"),
        "advance_count": sum(1 for r in rows if r.advance_type == "advance"),
    }
