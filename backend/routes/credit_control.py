from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from backend.database import get_db
from backend.dependencies import get_current_user
from backend.models import Customer
from backend.schemas import CreditApprovalRequest

router = APIRouter(prefix="/credit-control", tags=["Credit Control"])


@router.get("/customers")
def list_customer_credit(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    rows = db.query(Customer).order_by(Customer.id.desc()).all()
    return [
        {
            "id": c.id,
            "name": c.name,
            "balance": float(c.balance or 0),
            "credit_limit": float(getattr(c, "credit_limit", 0) or 0),
        }
        for c in rows
    ]


@router.post("/customers/{customer_id}/set-limit")
def set_credit_limit(
    customer_id: int,
    payload: dict,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    customer = db.query(Customer).filter(Customer.id == customer_id).first()
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")
    limit = float(payload.get("credit_limit", 0) or 0)
    if limit < 0:
        raise HTTPException(status_code=400, detail="credit_limit cannot be negative")
    customer.credit_limit = limit
    db.commit()
    return {"message": "Credit limit updated", "customer_id": customer.id, "credit_limit": float(customer.credit_limit or 0)}


@router.post("/validate")
def validate_credit(
    data: CreditApprovalRequest,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    customer = db.query(Customer).filter(Customer.id == data.customer_id).first()
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")

    current_balance = float(customer.balance or 0)
    credit_limit = float(getattr(customer, "credit_limit", 0) or 0)
    requested_total = float(data.requested_total or 0)
    would_be_balance = current_balance + requested_total
    requires_approval = credit_limit > 0 and would_be_balance > credit_limit
    allowed = not requires_approval

    return {
        "allowed": allowed,
        "customer_id": customer.id,
        "current_balance": current_balance,
        "credit_limit": credit_limit,
        "requested_total": requested_total,
        "would_be_balance": would_be_balance,
        "requires_approval": requires_approval,
        "message": "Credit limit exceeded" if requires_approval else "Credit check passed",
    }


@router.post("/override")
def override_credit_limit(
    data: CreditApprovalRequest,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    customer = db.query(Customer).filter(Customer.id == data.customer_id).first()
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")

    current_balance = float(customer.balance or 0)
    credit_limit = float(getattr(customer, "credit_limit", 0) or 0)
    requested_total = float(data.requested_total or 0)
    would_be_balance = current_balance + requested_total

    return {
        "allowed": True,
        "customer_id": customer.id,
        "current_balance": current_balance,
        "credit_limit": credit_limit,
        "requested_total": requested_total,
        "would_be_balance": would_be_balance,
        "requires_approval": False,
        "message": "Credit override approved",
        "override_by": getattr(current_user, "username", None),
    }
