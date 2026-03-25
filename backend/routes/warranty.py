from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from backend.database import get_db
from backend.dependencies import get_current_user
from backend.models import Warranty, Sale, Product, Customer
from backend.schemas import WarrantyCreate

router = APIRouter(prefix="/warranty", tags=["Warranty"])

@router.get("/")
def list_warranties(db: Session = Depends(get_db)):
    rows = db.query(Warranty).all()
    return [
        {
            "id": r.id,
            "sale_id": r.sale_id,
            "product_id": r.product_id,
            "customer_id": r.customer_id,
            "status": r.status,
            "start_date": r.start_date.isoformat() if r.start_date else None,
            "end_date": r.end_date.isoformat() if r.end_date else None,
            "notes": r.notes,
        } for r in rows
    ]

@router.post("/")
def create_warranty(data: WarrantyCreate, db: Session = Depends(get_db)):
    if not db.query(Sale).filter(Sale.id == data.sale_id).first():
        raise HTTPException(404, "Sale not found")
    if not db.query(Product).filter(Product.id == data.product_id).first():
        raise HTTPException(404, "Product not found")
    if not db.query(Customer).filter(Customer.id == data.customer_id).first():
        raise HTTPException(404, "Customer not found")

    w = Warranty(**data.model_dump())
    db.add(w)
    db.commit()
    db.refresh(w)
    return {"message": "Warranty created", "id": w.id}

@router.post("/{id}/claim")
def claim_warranty(id: int, db: Session = Depends(get_db)):
    w = db.query(Warranty).filter(Warranty.id == id).first()
    if not w:
        raise HTTPException(404, "Warranty not found")
    w.status = "claimed"
    db.commit()
    return {"message": "Warranty claimed"}
