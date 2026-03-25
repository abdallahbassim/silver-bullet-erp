from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session, joinedload

from backend.audit import log_action
from backend.database import get_db
from backend.dependencies import get_current_user
from backend.models import Customer, Product, Sale, SaleItem, Stock, StockMovement
from backend.schemas import SaleCreate, SaleResponse
from backend.scope_guard import enforce_warehouse_scope

router = APIRouter(prefix="/sales", tags=["Sales"])


@router.get("/", response_model=list[SaleResponse])
def list_sales(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    rows = db.query(Sale).options(joinedload(Sale.items)).order_by(Sale.id.desc()).all()
    return rows


@router.post("/", response_model=SaleResponse)
def create_sale(
    data: SaleCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    enforce_warehouse_scope(db, current_user.id, data.warehouse_id)

    customer = db.query(Customer).filter(Customer.id == data.customer_id).first()
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")
    if not data.items:
        raise HTTPException(status_code=400, detail="At least one item is required")

    total_amount = 0.0
    sale = Sale(
        customer_id=data.customer_id,
        warehouse_id=data.warehouse_id,
        paid_amount=float(data.paid_amount or 0),
        payment_status="unpaid",
        total_amount=0,
    )
    db.add(sale)
    db.flush()

    for item in data.items:
        product = db.query(Product).filter(Product.id == item.product_id).first()
        if not product:
            raise HTTPException(status_code=404, detail=f"Product {item.product_id} not found")

        stock = db.query(Stock).filter_by(product_id=item.product_id, warehouse_id=data.warehouse_id).first()
        if not stock or stock.quantity < item.quantity:
            raise HTTPException(status_code=400, detail=f"Not enough stock for product {item.product_id}")

        line_total = float(item.quantity) * float(item.unit_price)
        total_amount += line_total

        db.add(SaleItem(
            sale_id=sale.id,
            product_id=item.product_id,
            quantity=item.quantity,
            unit_price=float(item.unit_price),
            line_total=line_total,
        ))

        stock.quantity -= item.quantity
        db.add(StockMovement(
            product_id=item.product_id,
            warehouse_id=data.warehouse_id,
            movement_type="sale",
            quantity=-item.quantity,
            reference_type="sale",
            reference_id=sale.id,
            note=f"Sale #{sale.id}",
        ))

    credit_limit = float(getattr(customer, "credit_limit", 0) or 0)
    would_be_balance = float(customer.balance or 0) + (float(total_amount) - float(sale.paid_amount or 0))
    if credit_limit > 0 and would_be_balance > credit_limit:
        raise HTTPException(status_code=400, detail=f"Customer credit limit exceeded. Limit={credit_limit}, new balance={would_be_balance}")

    sale.total_amount = total_amount
    sale.payment_status = "paid" if float(sale.paid_amount or 0) >= float(total_amount) else "partial" if float(sale.paid_amount or 0) > 0 else "unpaid"
    customer.balance = float(customer.balance or 0) + (float(total_amount) - float(sale.paid_amount or 0))

    db.commit()
    db.refresh(sale)
    log_action(db, getattr(current_user, "username", None), "create", "sale", sale.id, f"warehouse={data.warehouse_id}")
    db.commit()
    return db.query(Sale).options(joinedload(Sale.items)).filter(Sale.id == sale.id).first()
