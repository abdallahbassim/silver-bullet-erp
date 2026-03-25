from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from backend.audit import log_action
from backend.database import get_db
from backend.dependencies import get_current_user, require_roles
from backend.models import Supplier
from backend.schemas import SupplierCreate, SupplierResponse

router = APIRouter(prefix="/suppliers", tags=["Suppliers"])


@router.post("/", response_model=SupplierResponse)
def create_supplier(
    data: SupplierCreate,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("Admin", "Manager", "Sales")),
):
    exists = db.query(Supplier).filter(Supplier.name == data.name).first()
    if exists:
        raise HTTPException(status_code=400, detail="Supplier already exists")

    supplier = Supplier(**data.model_dump(), balance=0)
    db.add(supplier)
    db.commit()
    db.refresh(supplier)
    log_action(db, getattr(current_user, "username", None), "create", "supplier", supplier.id, supplier.name)
    db.commit()
    return supplier


@router.get("/", response_model=list[SupplierResponse])
def get_suppliers(
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("Admin", "Manager", "Sales")),
):
    return db.query(Supplier).order_by(Supplier.id.asc()).all()
