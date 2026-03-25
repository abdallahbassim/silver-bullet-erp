from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from backend.database import get_db
from backend.dependencies import get_current_user
from backend.models import Product, Sale, Stock, TransferRequest, Warehouse

router = APIRouter(prefix="/mobile-workspace", tags=["Mobile Workspace"])


@router.get("/summary")
def mobile_summary(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    products = db.query(Product).count()
    warehouses = db.query(Warehouse).count()
    sales = db.query(Sale).order_by(Sale.id.desc()).limit(10).all()
    low_stock = sum(1 for s in db.query(Stock).all() if int(s.quantity or 0) <= 3)
    pending_transfers = db.query(TransferRequest).filter(TransferRequest.status == "pending").count()

    return {
        "products_count": products,
        "warehouses_count": warehouses,
        "recent_sales_count": len(sales),
        "recent_sales_total": sum(float(s.total_amount or 0) for s in sales),
        "low_stock_items": low_stock,
        "pending_transfers": pending_transfers,
        "quick_actions": [
            {"key": "scan", "label": "Scan"},
            {"key": "sale", "label": "New Sale"},
            {"key": "transfer", "label": "Transfer"},
            {"key": "stock", "label": "Stock"},
        ],
    }


@router.get("/quick-stock")
def quick_stock(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    rows = db.query(Stock, Product, Warehouse).join(Product, Product.id == Stock.product_id).join(Warehouse, Warehouse.id == Stock.warehouse_id).limit(50).all()
    return [
        {
            "product_id": s.product_id,
            "part_number": p.part_number,
            "product_name": p.name,
            "warehouse_id": s.warehouse_id,
            "warehouse_name": w.name,
            "quantity": int(s.quantity or 0),
        }
        for s, p, w in rows
    ]


@router.get("/recent-sales")
def recent_sales(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    rows = db.query(Sale).order_by(Sale.id.desc()).limit(20).all()
    return [
        {
            "id": r.id,
            "customer_id": r.customer_id,
            "warehouse_id": r.warehouse_id,
            "total_amount": float(r.total_amount or 0),
            "payment_status": r.payment_status,
            "created_at": r.created_at.isoformat() if r.created_at else None,
        }
        for r in rows
    ]
