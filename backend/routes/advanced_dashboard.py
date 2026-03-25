from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from backend.database import get_db
from backend.dependencies import get_current_user
from backend.models import Sale, Purchase, Product

router = APIRouter(prefix="/advanced-dashboard", tags=["Advanced Dashboard"])

@router.get("/kpis")
def get_kpis(db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    sales = db.query(Sale).all()
    purchases = db.query(Purchase).all()
    products = db.query(Product).all()

    total_sales = sum(float(getattr(s, "total_amount", getattr(s, "total", 0)) or 0) for s in sales)
    total_purchases = sum(float(getattr(p, "total_amount", getattr(p, "total", 0)) or 0) for p in purchases)
    inventory_value = sum(float(getattr(p, "purchase_price", 0) or 0) * float(getattr(p, "quantity", 0) or 0) for p in products)

    return {
        "total_sales": round(total_sales, 2),
        "total_purchases": round(total_purchases, 2),
        "profit_estimate": round(total_sales - total_purchases, 2),
        "inventory_value": round(inventory_value, 2),
        "products_count": len(products),
    }
