from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from backend.database import get_db
from backend.models import Product, Sale

router = APIRouter(prefix="/insights", tags=["Insights"])

@router.get("/top-products")
def top_products(db: Session = Depends(get_db)):
    sales = db.query(Sale).all()
    result = {}
    for s in sales:
        pid = getattr(s, "product_id", None)
        if pid:
            result[pid] = result.get(pid, 0) + float(getattr(s, "total", 0))
    return sorted(result.items(), key=lambda x: x[1], reverse=True)[:10]

@router.get("/low-stock")
def low_stock(db: Session = Depends(get_db)):
    products = db.query(Product).all()
    return [
        {"id": p.id, "name": p.name}
        for p in products
        if float(getattr(p,"quantity",0)) <= float(getattr(p,"reorder_min_qty",0))
    ]

@router.get("/slow-moving")
def slow_moving(db: Session = Depends(get_db)):
    sales = db.query(Sale).all()
    sold = set(getattr(s,"product_id",None) for s in sales)
    products = db.query(Product).all()
    return [p.name for p in products if p.id not in sold]
