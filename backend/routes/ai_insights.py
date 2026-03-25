from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func

from backend.database import get_db
from backend.dependencies import get_current_user
from backend.models import Product, Stock, Sale

router = APIRouter(prefix="/ai", tags=["AI Insights"])


@router.get("/recommendations")
def get_recommendations(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    low_stock = (
        db.query(Product.name, func.coalesce(func.sum(Stock.quantity), 0).label("qty"))
        .outerjoin(Stock, Stock.product_id == Product.id)
        .group_by(Product.id)
        .having(func.coalesce(func.sum(Stock.quantity), 0) < 5)
        .all()
    )

    fast_selling = (
        db.query(Product.name, func.count(Sale.id).label("sales_count"))
        .join(Sale, Sale.id == Sale.id)  # simplified placeholder
        .group_by(Product.id)
        .limit(5)
        .all()
    )

    return {
        "low_stock_alerts": [
            f"Product '{p.name}' is low on stock" for p in low_stock
        ],
        "suggestions": [
            f"Consider restocking '{p.name}'" for p in low_stock
        ],
        "top_products_hint": [
            f"Product '{p.name}' is frequently sold" for p in fast_selling
        ]
    }
