from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func

from backend.database import get_db
from backend.dependencies import get_current_user
from backend.models import Product, Stock

router = APIRouter(prefix="/auto-reorder", tags=["Auto Reorder"])

MIN_STOCK = 10

@router.get("/suggestions")
def auto_reorder(db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    products = (
        db.query(
            Product.id,
            Product.name,
            Product.part_number,
            func.coalesce(func.sum(Stock.quantity), 0).label("qty")
        )
        .outerjoin(Stock, Stock.product_id == Product.id)
        .group_by(Product.id)
        .all()
    )

    suggestions = []
    for p in products:
        if p.qty < MIN_STOCK:
            suggestions.append({
                "product_id": p.id,
                "name": p.name,
                "part_number": p.part_number,
                "current_stock": int(p.qty),
                "recommended_order": int(MIN_STOCK - p.qty)
            })

    return {
        "count": len(suggestions),
        "suggestions": suggestions
    }
