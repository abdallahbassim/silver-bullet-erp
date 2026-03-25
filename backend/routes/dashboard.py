from fastapi import APIRouter, Depends
from sqlalchemy import func
from sqlalchemy.orm import Session

from backend.database import get_db
from backend.dependencies import get_current_user
from backend.models import Customer, Employee, Expense, Payroll, Product, Purchase, Sale, Stock, Supplier, Warehouse

router = APIRouter(prefix="/dashboard", tags=["Dashboard"])


@router.get("/summary")
def get_summary(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    sales_total = float(db.query(func.coalesce(func.sum(Sale.total_amount), 0)).scalar() or 0)
    purchases_total = float(db.query(func.coalesce(func.sum(Purchase.total_amount), 0)).scalar() or 0)
    customer_balance = float(db.query(func.coalesce(func.sum(Customer.balance), 0)).scalar() or 0)
    supplier_balance = float(db.query(func.coalesce(func.sum(Supplier.balance), 0)).scalar() or 0)
    stock_qty = int(db.query(func.coalesce(func.sum(Stock.quantity), 0)).scalar() or 0)
    expense_total = float(db.query(func.coalesce(func.sum(Expense.amount), 0)).scalar() or 0)
    payroll_total = float(db.query(func.coalesce(func.sum(Payroll.net_salary), 0)).scalar() or 0)

    low_stock_rows = (
        db.query(Stock, Product, Warehouse)
        .join(Product, Product.id == Stock.product_id)
        .join(Warehouse, Warehouse.id == Stock.warehouse_id)
        .filter(Stock.quantity <= 5)
        .order_by(Stock.quantity.asc())
        .limit(20)
        .all()
    )

    reorder_rows = (
        db.query(
            Product.id.label("product_id"),
            Product.part_number.label("part_number"),
            Product.name.label("product_name"),
            func.coalesce(func.sum(Stock.quantity), 0).label("total_qty"),
        )
        .outerjoin(Stock, Stock.product_id == Product.id)
        .group_by(Product.id, Product.part_number, Product.name)
        .having(func.coalesce(func.sum(Stock.quantity), 0) <= 10)
        .order_by(func.coalesce(func.sum(Stock.quantity), 0).asc())
        .limit(20)
        .all()
    )

    top_products_rows = (
        db.query(
            Product.part_number.label("part_number"),
            Product.name.label("product_name"),
            func.coalesce(func.sum(Stock.quantity), 0).label("current_stock"),
        )
        .outerjoin(Stock, Stock.product_id == Product.id)
        .group_by(Product.id, Product.part_number, Product.name)
        .order_by(func.coalesce(func.sum(Stock.quantity), 0).desc())
        .limit(10)
        .all()
    )

    # Simple monthly buckets by record order for demo KPI charts
    recent_sales = db.query(Sale).order_by(Sale.created_at.asc()).all()
    recent_purchases = db.query(Purchase).order_by(Purchase.created_at.asc()).all()
    recent_expenses = db.query(Expense).order_by(Expense.expense_date.asc()).all()

    sales_series = [
        {"label": f"S{i+1}", "value": float(x.total_amount or 0)}
        for i, x in enumerate(recent_sales[-8:])
    ]
    purchases_series = [
        {"label": f"P{i+1}", "value": float(x.total_amount or 0)}
        for i, x in enumerate(recent_purchases[-8:])
    ]
    expenses_series = [
        {"label": f"E{i+1}", "value": float(x.amount or 0)}
        for i, x in enumerate(recent_expenses[-8:])
    ]

    gross_profit = round(sales_total - purchases_total - expense_total - payroll_total, 2)
    stock_value_estimate = round(purchases_total, 2)

    return {
        "products": db.query(Product).count(),
        "warehouses": db.query(Warehouse).count(),
        "customers": db.query(Customer).count(),
        "suppliers": db.query(Supplier).count(),
        "employees": db.query(Employee).count(),
        "sales_total": sales_total,
        "purchases_total": purchases_total,
        "customer_balance": customer_balance,
        "supplier_balance": supplier_balance,
        "stock_quantity": stock_qty,
        "expense_total": expense_total,
        "payroll_total": payroll_total,
        "gross_profit_estimate": gross_profit,
        "stock_value_estimate": stock_value_estimate,
        "low_stock": [
            {
                "product_id": stock.product_id,
                "product_name": product.name,
                "part_number": product.part_number,
                "warehouse_id": stock.warehouse_id,
                "warehouse_name": warehouse.name,
                "quantity": stock.quantity,
            }
            for stock, product, warehouse in low_stock_rows
        ],
        "reorder_suggestions": [
            {
                "product_id": row.product_id,
                "part_number": row.part_number,
                "product_name": row.product_name,
                "current_total_qty": int(row.total_qty or 0),
                "suggested_reorder_qty": max(0, 20 - int(row.total_qty or 0)),
            }
            for row in reorder_rows
        ],
        "top_products": [
            {
                "part_number": row.part_number,
                "product_name": row.product_name,
                "current_stock": int(row.current_stock or 0),
            }
            for row in top_products_rows
        ],
        "sales_series": sales_series,
        "purchases_series": purchases_series,
        "expenses_series": expenses_series,
    }


@router.get("/product-stock/{product_id}")
def get_product_stock_preview(
    product_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    rows = (
        db.query(Stock, Warehouse)
        .join(Warehouse, Warehouse.id == Stock.warehouse_id)
        .filter(Stock.product_id == product_id)
        .order_by(Warehouse.name.asc())
        .all()
    )
    return [
        {
            "warehouse_id": stock.warehouse_id,
            "warehouse_name": warehouse.name,
            "quantity": stock.quantity,
        }
        for stock, warehouse in rows
    ]
