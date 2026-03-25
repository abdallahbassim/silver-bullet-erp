from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from backend.database import get_db
from backend.dependencies import get_current_user
from backend.models import (
    Customer,
    DeliveryDispatch,
    Expense,
    Product,
    Purchase,
    Sale,
    ServiceOrder,
    StockMovement,
    Supplier,
)

router = APIRouter(prefix="/executive-dashboard", tags=["Executive Dashboard"])


@router.get("/summary")
def executive_summary(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    sales = db.query(Sale).all()
    purchases = db.query(Purchase).all()
    expenses = db.query(Expense).all()
    products = db.query(Product).all()
    customers = db.query(Customer).all()
    suppliers = db.query(Supplier).all()
    service_orders = db.query(ServiceOrder).all()
    dispatches = db.query(DeliveryDispatch).all()
    stock_moves = db.query(StockMovement).all()

    sales_total = sum(float(getattr(x, "total_amount", getattr(x, "total", 0)) or 0) for x in sales)
    purchases_total = sum(float(getattr(x, "total_amount", getattr(x, "total", 0)) or 0) for x in purchases)
    expenses_total = sum(float(getattr(x, "amount", 0) or 0) for x in expenses)
    estimated_service_total = sum(float(getattr(x, "estimated_cost", 0) or 0) for x in service_orders)
    actual_service_total = sum(float(getattr(x, "actual_cost", 0) or 0) for x in service_orders)

    return {
        "sales": {
            "count": len(sales),
            "total": sales_total,
        },
        "purchases": {
            "count": len(purchases),
            "total": purchases_total,
        },
        "expenses": {
            "count": len(expenses),
            "total": expenses_total,
        },
        "stock": {
            "product_count": len(products),
            "movement_count": len(stock_moves),
            "low_stock_count": sum(
                1 for p in products
                if float(getattr(p, "reorder_min_qty", 0) or 0) > 0
                and float(getattr(p, "quantity", 0) or 0) <= float(getattr(p, "reorder_min_qty", 0) or 0)
            ),
        },
        "crm": {
            "customer_count": len(customers),
            "supplier_count": len(suppliers),
        },
        "service": {
            "orders_count": len(service_orders),
            "open_count": sum(1 for x in service_orders if getattr(x, "status", "") == "open"),
            "in_progress_count": sum(1 for x in service_orders if getattr(x, "status", "") == "in_progress"),
            "completed_count": sum(1 for x in service_orders if getattr(x, "status", "") == "completed"),
            "estimated_total": estimated_service_total,
            "actual_total": actual_service_total,
        },
        "dispatch": {
            "count": len(dispatches),
            "planned_count": sum(1 for x in dispatches if getattr(x, "status", "") == "planned"),
            "in_transit_count": sum(1 for x in dispatches if getattr(x, "status", "") == "in_transit"),
            "delivered_count": sum(1 for x in dispatches if getattr(x, "status", "") == "delivered"),
        },
        "profit_estimate": round(sales_total - purchases_total - expenses_total, 2),
    }
