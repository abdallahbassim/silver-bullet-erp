from datetime import datetime, timedelta

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from backend.database import get_db
from backend.dependencies import get_current_user
from backend.models import Customer, Product, Purchase, Sale, StockMovement, Supplier, Warehouse

router = APIRouter(prefix="/reports", tags=["Reports"])


def _parse_date_range(date_from: str | None, date_to: str | None):
    start = None
    end = None
    if date_from:
        start = datetime.fromisoformat(date_from)
    if date_to:
        end = datetime.fromisoformat(date_to) + timedelta(days=1)
    return start, end


@router.get("/customer-statement/{customer_id}")
def customer_statement(
    customer_id: int,
    date_from: str | None = Query(default=None),
    date_to: str | None = Query(default=None),
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    customer = db.query(Customer).filter(Customer.id == customer_id).first()
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")

    sales_q = db.query(Sale).filter(Sale.customer_id == customer_id)
    start, end = _parse_date_range(date_from, date_to)
    if start:
        sales_q = sales_q.filter(Sale.created_at >= start)
    if end:
        sales_q = sales_q.filter(Sale.created_at < end)

    sales = sales_q.order_by(Sale.created_at.desc()).all()

    return {
        "customer": {
            "id": customer.id,
            "name": customer.name,
            "phone": customer.phone,
            "email": customer.email,
            "balance": customer.balance,
        },
        "transactions": [
            {
                "id": sale.id,
                "date": sale.created_at.isoformat() if sale.created_at else None,
                "type": "sale",
                "total_amount": sale.total_amount,
                "paid_amount": sale.paid_amount,
                "payment_status": sale.payment_status,
            }
            for sale in sales
        ],
    }


@router.get("/supplier-statement/{supplier_id}")
def supplier_statement(
    supplier_id: int,
    date_from: str | None = Query(default=None),
    date_to: str | None = Query(default=None),
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    supplier = db.query(Supplier).filter(Supplier.id == supplier_id).first()
    if not supplier:
        raise HTTPException(status_code=404, detail="Supplier not found")

    purchases_q = db.query(Purchase).filter(Purchase.supplier_id == supplier_id)
    start, end = _parse_date_range(date_from, date_to)
    if start:
        purchases_q = purchases_q.filter(Purchase.created_at >= start)
    if end:
        purchases_q = purchases_q.filter(Purchase.created_at < end)

    purchases = purchases_q.order_by(Purchase.created_at.desc()).all()

    return {
        "supplier": {
            "id": supplier.id,
            "name": supplier.name,
            "phone": supplier.phone,
            "email": supplier.email,
            "balance": supplier.balance,
        },
        "transactions": [
            {
                "id": purchase.id,
                "date": purchase.created_at.isoformat() if purchase.created_at else None,
                "type": "purchase",
                "total_amount": purchase.total_amount,
                "paid_amount": purchase.paid_amount,
                "payment_status": purchase.payment_status,
            }
            for purchase in purchases
        ],
    }


@router.get("/sales-invoice/{sale_id}")
def sales_invoice(
    sale_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    sale = db.query(Sale).filter(Sale.id == sale_id).first()
    if not sale:
        raise HTTPException(status_code=404, detail="Sale not found")

    return {
        "invoice_no": f"SINV-{sale.id:06d}",
        "sale_id": sale.id,
        "customer_id": sale.customer_id,
        "warehouse_id": sale.warehouse_id,
        "date": sale.created_at.isoformat() if sale.created_at else None,
        "total_amount": sale.total_amount,
        "paid_amount": sale.paid_amount,
        "payment_status": sale.payment_status,
        "items": [
            {
                "product_id": item.product_id,
                "quantity": item.quantity,
                "unit_price": item.unit_price,
                "line_total": item.line_total,
            }
            for item in sale.items
        ],
    }


@router.get("/purchase-invoice/{purchase_id}")
def purchase_invoice(
    purchase_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    purchase = db.query(Purchase).filter(Purchase.id == purchase_id).first()
    if not purchase:
        raise HTTPException(status_code=404, detail="Purchase not found")

    return {
        "invoice_no": f"PINV-{purchase.id:06d}",
        "purchase_id": purchase.id,
        "supplier_id": purchase.supplier_id,
        "warehouse_id": purchase.warehouse_id,
        "date": purchase.created_at.isoformat() if purchase.created_at else None,
        "total_amount": purchase.total_amount,
        "paid_amount": purchase.paid_amount,
        "payment_status": purchase.payment_status,
        "items": [
            {
                "product_id": item.product_id,
                "quantity": item.quantity,
                "unit_price": item.unit_price,
                "line_total": item.line_total,
            }
            for item in purchase.items
        ],
    }


@router.get("/profit-report")
def profit_report(
    date_from: str | None = Query(default=None),
    date_to: str | None = Query(default=None),
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    sales_q = db.query(Sale)
    purchases_q = db.query(Purchase)
    start, end = _parse_date_range(date_from, date_to)
    if start:
        sales_q = sales_q.filter(Sale.created_at >= start)
        purchases_q = purchases_q.filter(Purchase.created_at >= start)
    if end:
        sales_q = sales_q.filter(Sale.created_at < end)
        purchases_q = purchases_q.filter(Purchase.created_at < end)

    sales = sales_q.all()
    purchases = purchases_q.all()

    sales_total = sum(x.total_amount for x in sales)
    purchases_total = sum(x.total_amount for x in purchases)
    gross_profit = sales_total - purchases_total

    return {
        "sales_total": sales_total,
        "purchases_total": purchases_total,
        "gross_profit": gross_profit,
        "sales_count": len(sales),
        "purchases_count": len(purchases),
    }


@router.get("/stock-history/{product_id}")
def stock_history(
    product_id: int,
    date_from: str | None = Query(default=None),
    date_to: str | None = Query(default=None),
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    product = db.query(Product).filter(Product.id == product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")

    q = db.query(StockMovement).filter(StockMovement.product_id == product_id)
    start, end = _parse_date_range(date_from, date_to)
    if start:
        q = q.filter(StockMovement.created_at >= start)
    if end:
        q = q.filter(StockMovement.created_at < end)

    rows = q.order_by(StockMovement.created_at.desc(), StockMovement.id.desc()).all()

    warehouses = {w.id: w.name for w in db.query(Warehouse).all()}

    return {
        "product": {
            "id": product.id,
            "part_number": product.part_number,
            "name": product.name,
            "barcode": product.barcode,
            "qr_code": product.qr_code,
        },
        "movements": [
            {
                "id": r.id,
                "warehouse_id": r.warehouse_id,
                "warehouse_name": warehouses.get(r.warehouse_id, str(r.warehouse_id)),
                "movement_type": r.movement_type,
                "quantity": r.quantity,
                "reference_type": r.reference_type,
                "reference_id": r.reference_id,
                "note": r.note,
                "created_at": r.created_at.isoformat() if r.created_at else None,
            }
            for r in rows
        ],
    }


@router.get("/customer-aging")
def customer_aging(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    customers = db.query(Customer).order_by(Customer.name.asc()).all()
    rows = []
    for c in customers:
        balance = float(c.balance or 0)
        rows.append({
            "customer_id": c.id,
            "customer_name": c.name,
            "balance": balance,
            "bucket": "current" if balance <= 0 else "outstanding",
        })
    return rows


@router.get("/supplier-aging")
def supplier_aging(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    suppliers = db.query(Supplier).order_by(Supplier.name.asc()).all()
    rows = []
    for s in suppliers:
        balance = float(s.balance or 0)
        rows.append({
            "supplier_id": s.id,
            "supplier_name": s.name,
            "balance": balance,
            "bucket": "current" if balance <= 0 else "outstanding",
        })
    return rows
