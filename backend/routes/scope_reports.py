from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from sqlalchemy import func

from backend.database import get_db
from backend.dependencies import get_current_user
from backend.models import Branch, Customer, Expense, Product, Purchase, Sale, Stock, Supplier, Warehouse

router = APIRouter(prefix="/scope-reports", tags=["Scope Reports"])


def _warehouse_ids_for_scope(db: Session, company_id: int | None, branch_id: int | None):
    q = db.query(Warehouse)
    if company_id:
        q = q.filter(getattr(Warehouse, "company_id") == company_id)
    if branch_id:
        q = q.filter(getattr(Warehouse, "branch_id") == branch_id)
    return [w.id for w in q.all()]


@router.get("/stock")
def scoped_stock(
    company_id: int | None = Query(default=None),
    branch_id: int | None = Query(default=None),
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    warehouse_ids = _warehouse_ids_for_scope(db, company_id, branch_id)
    q = db.query(Stock, Product, Warehouse).join(Product, Product.id == Stock.product_id).join(Warehouse, Warehouse.id == Stock.warehouse_id)
    if company_id or branch_id:
        if not warehouse_ids:
            return []
        q = q.filter(Stock.warehouse_id.in_(warehouse_ids))
    rows = q.order_by(Product.name.asc()).all()
    return [
        {
            "product_id": stock.product_id,
            "part_number": product.part_number,
            "product_name": product.name,
            "warehouse_id": stock.warehouse_id,
            "warehouse_name": warehouse.name,
            "company_id": getattr(warehouse, "company_id", None),
            "branch_id": getattr(warehouse, "branch_id", None),
            "quantity": stock.quantity,
        }
        for stock, product, warehouse in rows
    ]


@router.get("/sales")
def scoped_sales(
    company_id: int | None = Query(default=None),
    branch_id: int | None = Query(default=None),
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    warehouse_ids = _warehouse_ids_for_scope(db, company_id, branch_id)
    q = db.query(Sale, Customer, Warehouse).outerjoin(Customer, Customer.id == Sale.customer_id).outerjoin(Warehouse, Warehouse.id == Sale.warehouse_id)
    if company_id or branch_id:
        if not warehouse_ids:
            return []
        q = q.filter(Sale.warehouse_id.in_(warehouse_ids))
    rows = q.order_by(Sale.id.desc()).all()
    return [
        {
            "id": sale.id,
            "customer_name": customer.name if customer else None,
            "warehouse_name": warehouse.name if warehouse else None,
            "company_id": getattr(warehouse, "company_id", None) if warehouse else None,
            "branch_id": getattr(warehouse, "branch_id", None) if warehouse else None,
            "total_amount": sale.total_amount,
            "paid_amount": sale.paid_amount,
            "payment_status": sale.payment_status,
            "created_at": sale.created_at.isoformat() if sale.created_at else None,
        }
        for sale, customer, warehouse in rows
    ]


@router.get("/purchases")
def scoped_purchases(
    company_id: int | None = Query(default=None),
    branch_id: int | None = Query(default=None),
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    warehouse_ids = _warehouse_ids_for_scope(db, company_id, branch_id)
    q = db.query(Purchase, Supplier, Warehouse).outerjoin(Supplier, Supplier.id == Purchase.supplier_id).outerjoin(Warehouse, Warehouse.id == Purchase.warehouse_id)
    if company_id or branch_id:
        if not warehouse_ids:
            return []
        q = q.filter(Purchase.warehouse_id.in_(warehouse_ids))
    rows = q.order_by(Purchase.id.desc()).all()
    return [
        {
            "id": purchase.id,
            "supplier_name": supplier.name if supplier else None,
            "warehouse_name": warehouse.name if warehouse else None,
            "company_id": getattr(warehouse, "company_id", None) if warehouse else None,
            "branch_id": getattr(warehouse, "branch_id", None) if warehouse else None,
            "total_amount": purchase.total_amount,
            "paid_amount": purchase.paid_amount,
            "payment_status": purchase.payment_status,
            "created_at": purchase.created_at.isoformat() if purchase.created_at else None,
        }
        for purchase, supplier, warehouse in rows
    ]


@router.get("/dashboard")
def scoped_dashboard(
    company_id: int | None = Query(default=None),
    branch_id: int | None = Query(default=None),
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    warehouse_ids = _warehouse_ids_for_scope(db, company_id, branch_id)

    sales_q = db.query(Sale)
    purchases_q = db.query(Purchase)
    stock_q = db.query(Stock)
    if company_id or branch_id:
        if not warehouse_ids:
            return {
                "sales_total": 0,
                "purchases_total": 0,
                "stock_quantity": 0,
                "warehouses": 0,
                "expenses_total": float(db.query(func.coalesce(func.sum(Expense.amount), 0)).scalar() or 0),
            }
        sales_q = sales_q.filter(Sale.warehouse_id.in_(warehouse_ids))
        purchases_q = purchases_q.filter(Purchase.warehouse_id.in_(warehouse_ids))
        stock_q = stock_q.filter(Stock.warehouse_id.in_(warehouse_ids))

    return {
        "sales_total": float(db.query(func.coalesce(func.sum(sales_q.subquery().c.total_amount), 0)).scalar() or 0),
        "purchases_total": float(db.query(func.coalesce(func.sum(purchases_q.subquery().c.total_amount), 0)).scalar() or 0),
        "stock_quantity": int(db.query(func.coalesce(func.sum(stock_q.subquery().c.quantity), 0)).scalar() or 0),
        "warehouses": len(warehouse_ids) if (company_id or branch_id) else db.query(Warehouse).count(),
        "expenses_total": float(db.query(func.coalesce(func.sum(Expense.amount), 0)).scalar() or 0),
    }
