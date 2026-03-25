from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session, joinedload

from backend.audit import log_action
from backend.database import get_db
from backend.dependencies import get_current_user
from backend.models import Product, Purchase, PurchaseItem, Stock, StockMovement, Supplier
from backend.schemas import PurchaseCreate, PurchaseResponse
from backend.scope_guard import enforce_warehouse_scope

router = APIRouter(prefix="/purchases", tags=["Purchases"])


@router.get("/", response_model=list[PurchaseResponse])
def list_purchases(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    rows = db.query(Purchase).options(joinedload(Purchase.items)).order_by(Purchase.id.desc()).all()
    return rows


@router.post("/", response_model=PurchaseResponse)
def create_purchase(
    data: PurchaseCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    enforce_warehouse_scope(db, current_user.id, data.warehouse_id)

    supplier = db.query(Supplier).filter(Supplier.id == data.supplier_id).first()
    if not supplier:
        raise HTTPException(status_code=404, detail="Supplier not found")
    if not data.items:
        raise HTTPException(status_code=400, detail="At least one item is required")

    total_amount = 0.0
    purchase = Purchase(
        supplier_id=data.supplier_id,
        warehouse_id=data.warehouse_id,
        paid_amount=float(data.paid_amount or 0),
        payment_status="unpaid",
        total_amount=0,
    )
    db.add(purchase)
    db.flush()

    for item in data.items:
        product = db.query(Product).filter(Product.id == item.product_id).first()
        if not product:
            raise HTTPException(status_code=404, detail=f"Product {item.product_id} not found")

        line_total = float(item.quantity) * float(item.unit_price)
        total_amount += line_total

        db.add(PurchaseItem(
            purchase_id=purchase.id,
            product_id=item.product_id,
            quantity=item.quantity,
            unit_price=float(item.unit_price),
            line_total=line_total,
        ))

        stock = db.query(Stock).filter_by(product_id=item.product_id, warehouse_id=data.warehouse_id).first()
        if stock:
            stock.quantity += item.quantity
        else:
            db.add(Stock(product_id=item.product_id, warehouse_id=data.warehouse_id, quantity=item.quantity))

        db.add(StockMovement(
            product_id=item.product_id,
            warehouse_id=data.warehouse_id,
            movement_type="purchase",
            quantity=item.quantity,
            reference_type="purchase",
            reference_id=purchase.id,
            note=f"Purchase #{purchase.id}",
        ))

    purchase.total_amount = total_amount
    purchase.payment_status = "paid" if float(purchase.paid_amount or 0) >= float(total_amount) else "partial" if float(purchase.paid_amount or 0) > 0 else "unpaid"
    supplier.balance = float(supplier.balance or 0) + (float(total_amount) - float(purchase.paid_amount or 0))

    db.commit()
    db.refresh(purchase)
    log_action(db, getattr(current_user, "username", None), "create", "purchase", purchase.id, f"warehouse={data.warehouse_id}")
    db.commit()
    return db.query(Purchase).options(joinedload(Purchase.items)).filter(Purchase.id == purchase.id).first()
