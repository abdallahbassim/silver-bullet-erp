from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func

from backend.database import get_db
from backend.dependencies import get_current_user
from backend.models import Product, PurchaseItem, SaleItem, Stock

router = APIRouter(prefix="/profit-intelligence", tags=["Profit Intelligence"])


@router.get("/summary")
def profit_summary(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    sales_map = {
        row.product_id: {
            "qty_sold": int(row.qty_sold or 0),
            "sales_total": float(row.sales_total or 0),
        }
        for row in (
            db.query(
                SaleItem.product_id.label("product_id"),
                func.coalesce(func.sum(SaleItem.quantity), 0).label("qty_sold"),
                func.coalesce(func.sum(SaleItem.line_total), 0).label("sales_total"),
            )
            .group_by(SaleItem.product_id)
            .all()
        )
    }

    purchase_map = {
        row.product_id: {
            "qty_bought": int(row.qty_bought or 0),
            "purchase_total": float(row.purchase_total or 0),
        }
        for row in (
            db.query(
                PurchaseItem.product_id.label("product_id"),
                func.coalesce(func.sum(PurchaseItem.quantity), 0).label("qty_bought"),
                func.coalesce(func.sum(PurchaseItem.line_total), 0).label("purchase_total"),
            )
            .group_by(PurchaseItem.product_id)
            .all()
        )
    }

    stock_map = {
        row.product_id: int(row.stock_qty or 0)
        for row in (
            db.query(
                Stock.product_id.label("product_id"),
                func.coalesce(func.sum(Stock.quantity), 0).label("stock_qty"),
            )
            .group_by(Stock.product_id)
            .all()
        )
    }

    rows = []
    for product in db.query(Product).order_by(Product.id.asc()).all():
        sale_data = sales_map.get(product.id, {"qty_sold": 0, "sales_total": 0.0})
        purchase_data = purchase_map.get(product.id, {"qty_bought": 0, "purchase_total": 0.0})

        avg_sale = (sale_data["sales_total"] / sale_data["qty_sold"]) if sale_data["qty_sold"] else float(product.sale_price or 0)
        avg_cost = (purchase_data["purchase_total"] / purchase_data["qty_bought"]) if purchase_data["qty_bought"] else float(product.purchase_price or 0)

        gross_profit = float(sale_data["sales_total"]) - (avg_cost * sale_data["qty_sold"])
        margin_pct = ((gross_profit / sale_data["sales_total"]) * 100) if sale_data["sales_total"] else 0.0
        below_cost = avg_sale < avg_cost if sale_data["qty_sold"] else False
        dead_stock = stock_map.get(product.id, 0) > 0 and sale_data["qty_sold"] == 0

        rows.append({
            "product_id": product.id,
            "part_number": product.part_number,
            "name": product.name,
            "qty_sold": sale_data["qty_sold"],
            "sales_total": round(sale_data["sales_total"], 2),
            "avg_cost": round(avg_cost, 2),
            "avg_sale": round(avg_sale, 2),
            "gross_profit": round(gross_profit, 2),
            "margin_pct": round(margin_pct, 2),
            "current_stock": stock_map.get(product.id, 0),
            "below_cost": below_cost,
            "dead_stock": dead_stock,
        })

    best = sorted(rows, key=lambda x: x["gross_profit"], reverse=True)[:10]
    worst = sorted(rows, key=lambda x: x["gross_profit"])[:10]
    below_cost_rows = [x for x in rows if x["below_cost"]]
    dead_stock_rows = [x for x in rows if x["dead_stock"]]

    return {
        "best_products": best,
        "worst_products": worst,
        "below_cost_alerts": below_cost_rows,
        "dead_stock_alerts": dead_stock_rows,
        "all_products": rows,
    }
