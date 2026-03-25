from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from backend.audit import log_action
from backend.database import get_db
from backend.dependencies import get_current_user
from backend.models import Product, Stock, StockMovement
from backend.scope_guard import enforce_warehouse_scope

router = APIRouter(prefix="/stock-actions", tags=["Stock Actions"])


@router.post("/adjust")
def adjust_stock(
    payload: dict,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    product_id = payload.get("product_id")
    warehouse_id = payload.get("warehouse_id")
    quantity = payload.get("quantity")
    note = payload.get("note")

    if product_id is None or warehouse_id is None or quantity is None:
        raise HTTPException(status_code=400, detail="product_id, warehouse_id and quantity are required")

    enforce_warehouse_scope(db, current_user.id, int(warehouse_id))

    product = db.query(Product).filter(Product.id == int(product_id)).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")

    stock = db.query(Stock).filter_by(product_id=int(product_id), warehouse_id=int(warehouse_id)).first()
    if not stock:
        stock = Stock(product_id=int(product_id), warehouse_id=int(warehouse_id), quantity=0)
        db.add(stock)
        db.flush()

    new_qty = int(stock.quantity) + int(quantity)
    if new_qty < 0:
        raise HTTPException(status_code=400, detail="Adjustment would make stock negative")

    stock.quantity = new_qty
    db.add(StockMovement(
        product_id=int(product_id),
        warehouse_id=int(warehouse_id),
        movement_type="adjustment",
        quantity=int(quantity),
        reference_type="stock_adjustment",
        note=note or "Manual stock adjustment",
    ))

    db.commit()
    log_action(db, getattr(current_user, "username", None), "adjust_stock", "stock", None, f"product={product_id} warehouse={warehouse_id} qty={quantity}")
    db.commit()

    return {
        "message": "Stock adjusted successfully",
        "product_id": int(product_id),
        "warehouse_id": int(warehouse_id),
        "new_quantity": stock.quantity,
    }
