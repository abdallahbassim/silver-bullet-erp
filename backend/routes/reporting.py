from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from backend.database import get_db
from backend.dependencies import get_current_user
from backend.models import Sale, Purchase, Product

router = APIRouter(prefix="/reporting", tags=["Reporting"])

@router.get("/profit-loss")
def profit_loss(db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    sales = db.query(Sale).all()
    purchases = db.query(Purchase).all()

    total_sales = sum(float(getattr(s, "total_amount", getattr(s, "total", 0)) or 0) for s in sales)
    total_cost = sum(float(getattr(p, "total_amount", getattr(p, "total", 0)) or 0) for p in purchases)

    return {
        "total_sales": round(total_sales, 2),
        "total_cost": round(total_cost, 2),
        "profit": round(total_sales - total_cost, 2)
    }

@router.get("/inventory-report")
def inventory_report(db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    products = db.query(Product).all()
    return [
        {
            "id": p.id,
            "name": p.name,
            "qty": float(getattr(p, "quantity", 0) or 0),
            "value": float(getattr(p, "purchase_price", 0) or 0) * float(getattr(p, "quantity", 0) or 0)
        }
        for p in products
    ]
