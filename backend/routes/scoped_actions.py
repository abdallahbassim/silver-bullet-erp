from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from backend.audit import log_action
from backend.database import get_db
from backend.dependencies import get_current_user
from backend.models import Purchase, Sale, Stock
from backend.scope_guard import enforce_warehouse_scope

router = APIRouter(prefix="/scoped-actions", tags=["Scoped Actions"])


@router.post("/sales/{sale_id}/cancel")
def cancel_sale_scoped(
    sale_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    sale = db.query(Sale).filter(Sale.id == sale_id).first()
    if not sale:
        raise HTTPException(status_code=404, detail="Sale not found")
    enforce_warehouse_scope(db, current_user.id, sale.warehouse_id)
    if getattr(sale, "payment_status", "") == "cancelled":
        return {"message": "Sale already cancelled"}
    sale.payment_status = "cancelled"
    db.commit()
    log_action(db, getattr(current_user, "username", None), "cancel", "sale", sale.id, f"warehouse={sale.warehouse_id}")
    db.commit()
    return {"message": "Sale cancelled", "sale_id": sale.id}


@router.post("/purchases/{purchase_id}/cancel")
def cancel_purchase_scoped(
    purchase_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    purchase = db.query(Purchase).filter(Purchase.id == purchase_id).first()
    if not purchase:
        raise HTTPException(status_code=404, detail="Purchase not found")
    enforce_warehouse_scope(db, current_user.id, purchase.warehouse_id)
    if getattr(purchase, "payment_status", "") == "cancelled":
        return {"message": "Purchase already cancelled"}
    purchase.payment_status = "cancelled"
    db.commit()
    log_action(db, getattr(current_user, "username", None), "cancel", "purchase", purchase.id, f"warehouse={purchase.warehouse_id}")
    db.commit()
    return {"message": "Purchase cancelled", "purchase_id": purchase.id}


@router.post("/stock/{product_id}/{warehouse_id}/set")
def set_stock_quantity_scoped(
    product_id: int,
    warehouse_id: int,
    payload: dict,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    enforce_warehouse_scope(db, current_user.id, warehouse_id)
    if "quantity" not in payload:
        raise HTTPException(status_code=400, detail="quantity is required")
    qty = int(payload["quantity"])
    if qty < 0:
        raise HTTPException(status_code=400, detail="quantity cannot be negative")
    row = db.query(Stock).filter(Stock.product_id == product_id, Stock.warehouse_id == warehouse_id).first()
    if not row:
        row = Stock(product_id=product_id, warehouse_id=warehouse_id, quantity=qty)
        db.add(row)
    else:
        row.quantity = qty
    db.commit()
    log_action(db, getattr(current_user, "username", None), "set_stock", "stock", None, f"product={product_id} warehouse={warehouse_id} qty={qty}")
    db.commit()
    return {"message": "Stock quantity set", "product_id": product_id, "warehouse_id": warehouse_id, "quantity": qty}
