from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func

from backend.database import get_db
from backend.dependencies import get_current_user
from backend.models import Product, SaleItem, Stock, Supplier

router = APIRouter(prefix="/forecasting", tags=["Forecasting"])


@router.get("/demand")
def demand_forecast(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    sales_rows = (
        db.query(
            Product.id.label("product_id"),
            Product.part_number.label("part_number"),
            Product.name.label("name"),
            func.coalesce(func.sum(SaleItem.quantity), 0).label("qty_sold"),
        )
        .outerjoin(SaleItem, SaleItem.product_id == Product.id)
        .group_by(Product.id, Product.part_number, Product.name)
        .all()
    )

    stock_rows = {
        r.product_id: int(r.stock_qty or 0)
        for r in db.query(
            Stock.product_id.label("product_id"),
            func.coalesce(func.sum(Stock.quantity), 0).label("stock_qty"),
        ).group_by(Stock.product_id).all()
    }

    suggestions = []
    for r in sales_rows:
        sold = int(r.qty_sold or 0)
        current = stock_rows.get(r.product_id, 0)
        forecast_next_cycle = max(0, sold)
        shortage_risk = max(0, forecast_next_cycle - current)
        confidence = "high" if sold >= 10 else "medium" if sold >= 3 else "low"

        suggestions.append({
            "product_id": r.product_id,
            "part_number": r.part_number,
            "name": r.name,
            "historical_qty_sold": sold,
            "current_stock": current,
            "forecast_next_cycle": forecast_next_cycle,
            "shortage_risk": shortage_risk,
            "confidence": confidence,
        })

    return {
        "items": sorted(suggestions, key=lambda x: x["shortage_risk"], reverse=True),
    }


@router.get("/purchase-suggestions")
def purchase_suggestions(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    suppliers = db.query(Supplier).order_by(Supplier.id.asc()).all()
    default_supplier = suppliers[0].id if suppliers else None

    sales_rows = (
        db.query(
            Product.id.label("product_id"),
            Product.part_number.label("part_number"),
            Product.name.label("name"),
            Product.purchase_price.label("purchase_price"),
            func.coalesce(func.sum(SaleItem.quantity), 0).label("qty_sold"),
        )
        .outerjoin(SaleItem, SaleItem.product_id == Product.id)
        .group_by(Product.id, Product.part_number, Product.name, Product.purchase_price)
        .all()
    )

    stock_rows = {
        r.product_id: int(r.stock_qty or 0)
        for r in db.query(
            Stock.product_id.label("product_id"),
            func.coalesce(func.sum(Stock.quantity), 0).label("stock_qty"),
        ).group_by(Stock.product_id).all()
    }

    suggestions = []
    total_estimated_cost = 0.0

    for r in sales_rows:
        sold = int(r.qty_sold or 0)
        current = stock_rows.get(r.product_id, 0)
        target_stock = max(10, sold)
        reorder_qty = max(0, target_stock - current)
        if reorder_qty > 0:
            est_cost = float(r.purchase_price or 0) * reorder_qty
            total_estimated_cost += est_cost
            suggestions.append({
                "product_id": r.product_id,
                "part_number": r.part_number,
                "name": r.name,
                "current_stock": current,
                "target_stock": target_stock,
                "recommended_order_qty": reorder_qty,
                "estimated_unit_cost": float(r.purchase_price or 0),
                "estimated_total_cost": round(est_cost, 2),
                "suggested_supplier_id": default_supplier,
            })

    return {
        "count": len(suggestions),
        "total_estimated_cost": round(total_estimated_cost, 2),
        "suggestions": sorted(suggestions, key=lambda x: x["recommended_order_qty"], reverse=True),
    }
