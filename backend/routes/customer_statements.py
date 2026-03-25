from datetime import datetime
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from backend.database import get_db
from backend.dependencies import get_current_user
from backend.models import Customer, Sale

router = APIRouter(prefix="/customer-statements", tags=["Customer Statements"])


def _days_between(created_at):
    if not created_at:
        return 0
    try:
        delta = datetime.utcnow() - created_at
        return max(delta.days, 0)
    except Exception:
        return 0


@router.get("/summary")
def customer_statement_summary(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    customers = db.query(Customer).all()
    sales = db.query(Sale).all()

    total_receivables = 0.0
    overdue_amount = 0.0
    bucket_0_30 = 0.0
    bucket_31_60 = 0.0
    bucket_61_90 = 0.0
    bucket_90_plus = 0.0

    for sale in sales:
        open_amount = float(sale.total_amount or 0) - float(sale.paid_amount or 0)
        if open_amount <= 0:
            continue
        total_receivables += open_amount
        age = _days_between(getattr(sale, "created_at", None))
        if age <= 30:
            bucket_0_30 += open_amount
        elif age <= 60:
            bucket_31_60 += open_amount
            overdue_amount += open_amount
        elif age <= 90:
            bucket_61_90 += open_amount
            overdue_amount += open_amount
        else:
            bucket_90_plus += open_amount
            overdue_amount += open_amount

    return {
        "customers_count": len(customers),
        "total_receivables": total_receivables,
        "overdue_amount": overdue_amount,
        "bucket_0_30": bucket_0_30,
        "bucket_31_60": bucket_31_60,
        "bucket_61_90": bucket_61_90,
        "bucket_90_plus": bucket_90_plus,
    }


@router.get("/customers")
def customer_statement_customers(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    customers = db.query(Customer).order_by(Customer.id.desc()).all()
    sales = db.query(Sale).all()

    rows = []
    for customer in customers:
        cust_sales = [s for s in sales if s.customer_id == customer.id]
        total_sales = sum(float(s.total_amount or 0) for s in cust_sales)
        total_paid = sum(float(s.paid_amount or 0) for s in cust_sales)
        outstanding = max(total_sales - total_paid, 0)

        aging = {"0_30": 0.0, "31_60": 0.0, "61_90": 0.0, "90_plus": 0.0}
        for sale in cust_sales:
            open_amount = float(sale.total_amount or 0) - float(sale.paid_amount or 0)
            if open_amount <= 0:
                continue
            age = _days_between(getattr(sale, "created_at", None))
            if age <= 30:
                aging["0_30"] += open_amount
            elif age <= 60:
                aging["31_60"] += open_amount
            elif age <= 90:
                aging["61_90"] += open_amount
            else:
                aging["90_plus"] += open_amount

        rows.append({
            "customer_id": customer.id,
            "customer_name": customer.name,
            "balance": float(customer.balance or 0),
            "credit_limit": float(getattr(customer, "credit_limit", 0) or 0),
            "total_sales": total_sales,
            "total_paid": total_paid,
            "outstanding": outstanding,
            "bucket_0_30": aging["0_30"],
            "bucket_31_60": aging["31_60"],
            "bucket_61_90": aging["61_90"],
            "bucket_90_plus": aging["90_plus"],
        })

    return rows


@router.get("/customer/{customer_id}")
def single_customer_statement(
    customer_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    customer = db.query(Customer).filter(Customer.id == customer_id).first()
    if not customer:
        return {"customer": None, "sales": [], "totals": {}}

    sales = db.query(Sale).filter(Sale.customer_id == customer_id).order_by(Sale.id.desc()).all()
    rows = []
    total_sales = 0.0
    total_paid = 0.0
    total_open = 0.0

    for sale in sales:
        total_amount = float(sale.total_amount or 0)
        paid_amount = float(sale.paid_amount or 0)
        open_amount = total_amount - paid_amount
        age_days = _days_between(getattr(sale, "created_at", None))
        total_sales += total_amount
        total_paid += paid_amount
        total_open += max(open_amount, 0)

        rows.append({
            "sale_id": sale.id,
            "warehouse_id": sale.warehouse_id,
            "payment_status": sale.payment_status,
            "total_amount": total_amount,
            "paid_amount": paid_amount,
            "open_amount": max(open_amount, 0),
            "age_days": age_days,
            "created_at": sale.created_at.isoformat() if sale.created_at else None,
        })

    return {
        "customer": {
            "id": customer.id,
            "name": customer.name,
            "balance": float(customer.balance or 0),
            "credit_limit": float(getattr(customer, "credit_limit", 0) or 0),
        },
        "sales": rows,
        "totals": {
            "total_sales": total_sales,
            "total_paid": total_paid,
            "total_open": total_open,
        }
    }
