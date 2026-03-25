from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from backend.audit import log_action
from backend.database import get_db
from backend.dependencies import get_current_user
from backend.models import Customer, CustomerPayment, Sale, Supplier, SupplierPayment, Purchase
from backend.schemas import (
    CustomerPaymentCreate,
    CustomerPaymentResponse,
    SupplierPaymentCreate,
    SupplierPaymentResponse,
)

router = APIRouter(prefix="/finance", tags=["Finance"])


@router.post("/customer-payments", response_model=CustomerPaymentResponse)
def create_customer_payment(
    data: CustomerPaymentCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    customer = db.query(Customer).filter(Customer.id == data.customer_id).first()
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")

    if data.sale_id:
        sale = db.query(Sale).filter(Sale.id == data.sale_id, Sale.customer_id == data.customer_id).first()
        if not sale:
            raise HTTPException(status_code=404, detail="Sale not found for customer")
        sale.paid_amount += data.amount
        if sale.paid_amount >= sale.total_amount:
            sale.payment_status = "paid"
        elif sale.paid_amount > 0:
            sale.payment_status = "partial"

    payment = CustomerPayment(**data.model_dump())
    db.add(payment)
    customer.balance -= data.amount
    log_action(db, getattr(current_user, "username", None), "create", "customer_payment", None, f"Customer {data.customer_id}, amount {data.amount}")
    db.commit()
    db.refresh(payment)
    return payment


@router.get("/customer-payments", response_model=list[CustomerPaymentResponse])
def get_customer_payments(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    return db.query(CustomerPayment).order_by(CustomerPayment.id.desc()).all()


@router.post("/supplier-payments", response_model=SupplierPaymentResponse)
def create_supplier_payment(
    data: SupplierPaymentCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    supplier = db.query(Supplier).filter(Supplier.id == data.supplier_id).first()
    if not supplier:
        raise HTTPException(status_code=404, detail="Supplier not found")

    if data.purchase_id:
        purchase = db.query(Purchase).filter(Purchase.id == data.purchase_id, Purchase.supplier_id == data.supplier_id).first()
        if not purchase:
            raise HTTPException(status_code=404, detail="Purchase not found for supplier")
        purchase.paid_amount += data.amount
        if purchase.paid_amount >= purchase.total_amount:
            purchase.payment_status = "paid"
        elif purchase.paid_amount > 0:
            purchase.payment_status = "partial"

    payment = SupplierPayment(**data.model_dump())
    db.add(payment)
    supplier.balance -= data.amount
    log_action(db, getattr(current_user, "username", None), "create", "supplier_payment", None, f"Supplier {data.supplier_id}, amount {data.amount}")
    db.commit()
    db.refresh(payment)
    return payment


@router.get("/supplier-payments", response_model=list[SupplierPaymentResponse])
def get_supplier_payments(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    return db.query(SupplierPayment).order_by(SupplierPayment.id.desc()).all()
