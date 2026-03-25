from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from backend.audit import log_action
from backend.database import get_db
from backend.dependencies import get_current_user, require_roles
from backend.models import Customer
from backend.schemas import CustomerCreate, CustomerResponse

router = APIRouter(prefix="/customers", tags=["Customers"])


@router.post("/", response_model=CustomerResponse)
def create_customer(
    data: CustomerCreate,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("Admin", "Manager", "Sales")),
):
    exists = db.query(Customer).filter(Customer.name == data.name).first()
    if exists:
        raise HTTPException(status_code=400, detail="Customer already exists")

    customer = Customer(**data.model_dump(), balance=0)
    db.add(customer)
    db.commit()
    db.refresh(customer)
    log_action(db, getattr(current_user, "username", None), "create", "customer", customer.id, customer.name)
    db.commit()
    return customer


@router.get("/", response_model=list[CustomerResponse])
def get_customers(
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("Admin", "Manager", "Sales")),
):
    return db.query(Customer).order_by(Customer.id.asc()).all()
