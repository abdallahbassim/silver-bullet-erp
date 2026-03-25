from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from backend.audit import log_action
from backend.database import get_db
from backend.dependencies import get_current_user
from backend.models import ApprovalRequest, Branch, Company, ExpenseRequest, Warehouse
from backend.schemas import ExpenseRequestCreate, ExpenseRequestUpdate

router = APIRouter(prefix="/expense-requests", tags=["Expense Requests"])


@router.get("/")
def list_expense_requests(
    status: str | None = None,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    q = db.query(ExpenseRequest)
    if status:
        q = q.filter(ExpenseRequest.status == status)
    rows = q.order_by(ExpenseRequest.id.desc()).all()
    return [
        {
            "id": r.id,
            "requested_by_user_id": r.requested_by_user_id,
            "company_id": r.company_id,
            "branch_id": r.branch_id,
            "warehouse_id": r.warehouse_id,
            "title": r.title,
            "category": r.category,
            "amount": float(r.amount or 0),
            "receipt_path": r.receipt_path,
            "notes": r.notes,
            "status": r.status,
            "created_at": r.created_at.isoformat() if r.created_at else None,
            "approved_at": r.approved_at.isoformat() if r.approved_at else None,
            "paid_at": r.paid_at.isoformat() if r.paid_at else None,
        }
        for r in rows
    ]


@router.post("/")
def create_expense_request(
    data: ExpenseRequestCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    if data.company_id and not db.query(Company).filter(Company.id == data.company_id).first():
        raise HTTPException(status_code=404, detail="Company not found")
    if data.branch_id and not db.query(Branch).filter(Branch.id == data.branch_id).first():
        raise HTTPException(status_code=404, detail="Branch not found")
    if data.warehouse_id and not db.query(Warehouse).filter(Warehouse.id == data.warehouse_id).first():
        raise HTTPException(status_code=404, detail="Warehouse not found")
    if float(data.amount or 0) <= 0:
        raise HTTPException(status_code=400, detail="amount must be greater than 0")

    row = ExpenseRequest(
        requested_by_user_id=getattr(current_user, "id", None),
        company_id=data.company_id,
        branch_id=data.branch_id,
        warehouse_id=data.warehouse_id,
        title=data.title,
        category=data.category,
        amount=float(data.amount),
        receipt_path=data.receipt_path,
        notes=data.notes,
        status="draft",
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    log_action(db, getattr(current_user, "username", None), "create", "expense_request", row.id, row.status)
    db.commit()
    return {"message": "Expense request created", "id": row.id}


@router.post("/{expense_id}/update")
def update_expense_request(
    expense_id: int,
    data: ExpenseRequestUpdate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    row = db.query(ExpenseRequest).filter(ExpenseRequest.id == expense_id).first()
    if not row:
        raise HTTPException(status_code=404, detail="Expense request not found")
    payload = data.model_dump(exclude_unset=True)
    for key, value in payload.items():
        setattr(row, key, value)
    db.commit()
    log_action(db, getattr(current_user, "username", None), "update", "expense_request", row.id, row.status)
    db.commit()
    return {"message": "Expense request updated", "id": row.id}


@router.post("/{expense_id}/submit")
def submit_expense_request(
    expense_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    row = db.query(ExpenseRequest).filter(ExpenseRequest.id == expense_id).first()
    if not row:
        raise HTTPException(status_code=404, detail="Expense request not found")
    row.status = "submitted"
    db.commit()

    approval = ApprovalRequest(
        approval_type="expense",
        reference_type="expense_request",
        reference_id=row.id,
        requested_by_user_id=getattr(current_user, "id", None),
        status="pending",
        level_required=1,
        current_level=1,
        title=f"Expense request #{row.id}",
        notes=row.notes,
    )
    db.add(approval)
    db.commit()

    log_action(db, getattr(current_user, "username", None), "submit", "expense_request", row.id, row.status)
    db.commit()
    return {"message": "Expense request submitted", "id": row.id}


@router.post("/{expense_id}/approve")
def approve_expense_request(
    expense_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    row = db.query(ExpenseRequest).filter(ExpenseRequest.id == expense_id).first()
    if not row:
        raise HTTPException(status_code=404, detail="Expense request not found")
    row.status = "approved"
    row.approved_at = datetime.utcnow()
    db.commit()
    log_action(db, getattr(current_user, "username", None), "approve", "expense_request", row.id, row.status)
    db.commit()
    return {"message": "Expense request approved", "id": row.id}


@router.post("/{expense_id}/mark-paid")
def mark_expense_paid(
    expense_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    row = db.query(ExpenseRequest).filter(ExpenseRequest.id == expense_id).first()
    if not row:
        raise HTTPException(status_code=404, detail="Expense request not found")
    row.status = "paid"
    row.paid_at = datetime.utcnow()
    db.commit()
    log_action(db, getattr(current_user, "username", None), "pay", "expense_request", row.id, row.status)
    db.commit()
    return {"message": "Expense request marked paid", "id": row.id}


@router.post("/{expense_id}/reject")
def reject_expense_request(
    expense_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    row = db.query(ExpenseRequest).filter(ExpenseRequest.id == expense_id).first()
    if not row:
        raise HTTPException(status_code=404, detail="Expense request not found")
    row.status = "rejected"
    db.commit()
    log_action(db, getattr(current_user, "username", None), "reject", "expense_request", row.id, row.status)
    db.commit()
    return {"message": "Expense request rejected", "id": row.id}


@router.get("/summary")
def expense_summary(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    rows = db.query(ExpenseRequest).all()
    return {
        "draft_count": sum(1 for r in rows if r.status == "draft"),
        "submitted_count": sum(1 for r in rows if r.status == "submitted"),
        "approved_count": sum(1 for r in rows if r.status == "approved"),
        "paid_count": sum(1 for r in rows if r.status == "paid"),
        "rejected_count": sum(1 for r in rows if r.status == "rejected"),
        "total_amount": sum(float(r.amount or 0) for r in rows),
        "approved_amount": sum(float(r.amount or 0) for r in rows if r.status in {"approved", "paid"}),
    }
