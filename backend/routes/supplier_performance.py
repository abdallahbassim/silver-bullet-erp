from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from backend.database import get_db
from backend.dependencies import get_current_user
from backend.models import Purchase, PurchaseItem, Supplier, SupplierPriceHistory, Product
from backend.schemas import SupplierPriceHistoryCreate

router = APIRouter(prefix="/supplier-performance", tags=["Supplier Performance"])


@router.get("/summary")
def supplier_summary(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    suppliers = db.query(Supplier).all()
    purchases = db.query(Purchase).all()

    rows = []
    for s in suppliers:
        sp = [p for p in purchases if p.supplier_id == s.id]
        total_orders = len(sp)
        total_value = sum(float(p.total_amount or 0) for p in sp)
        total_paid = sum(float(p.paid_amount or 0) for p in sp)
        unpaid_value = max(total_value - total_paid, 0)
        rows.append({
            "supplier_id": s.id,
            "supplier_name": s.name,
            "balance": float(s.balance or 0),
            "total_orders": total_orders,
            "total_value": total_value,
            "total_paid": total_paid,
            "unpaid_value": unpaid_value,
        })

    return {
        "rows": sorted(rows, key=lambda x: x["total_value"], reverse=True),
        "top_supplier_by_value": max(rows, key=lambda x: x["total_value"], default=None),
        "top_supplier_by_orders": max(rows, key=lambda x: x["total_orders"], default=None),
    }


@router.get("/price-history")
def list_price_history(
    supplier_id: int | None = None,
    product_id: int | None = None,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    q = db.query(SupplierPriceHistory)
    if supplier_id is not None:
        q = q.filter(SupplierPriceHistory.supplier_id == supplier_id)
    if product_id is not None:
        q = q.filter(SupplierPriceHistory.product_id == product_id)
    rows = q.order_by(SupplierPriceHistory.id.desc()).all()
    return [
        {
            "id": r.id,
            "supplier_id": r.supplier_id,
            "product_id": r.product_id,
            "unit_price": float(r.unit_price or 0),
            "lead_time_days": int(r.lead_time_days or 0),
            "notes": r.notes,
            "created_at": r.created_at.isoformat() if r.created_at else None,
        }
        for r in rows
    ]


@router.post("/price-history")
def create_price_history(
    data: SupplierPriceHistoryCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    if not db.query(Supplier).filter(Supplier.id == data.supplier_id).first():
        raise HTTPException(status_code=404, detail="Supplier not found")
    if not db.query(Product).filter(Product.id == data.product_id).first():
        raise HTTPException(status_code=404, detail="Product not found")
    if float(data.unit_price or 0) <= 0:
        raise HTTPException(status_code=400, detail="unit_price must be greater than 0")

    row = SupplierPriceHistory(**data.model_dump())
    db.add(row)
    db.commit()
    db.refresh(row)
    return {"message": "Supplier price history saved", "id": row.id}


@router.get("/product-comparison/{product_id}")
def product_supplier_comparison(
    product_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    if not db.query(Product).filter(Product.id == product_id).first():
        raise HTTPException(status_code=404, detail="Product not found")

    rows = db.query(SupplierPriceHistory).filter(SupplierPriceHistory.product_id == product_id).order_by(SupplierPriceHistory.unit_price.asc()).all()
    return [
        {
            "supplier_id": r.supplier_id,
            "product_id": r.product_id,
            "unit_price": float(r.unit_price or 0),
            "lead_time_days": int(r.lead_time_days or 0),
            "notes": r.notes,
            "created_at": r.created_at.isoformat() if r.created_at else None,
        }
        for r in rows
    ]
