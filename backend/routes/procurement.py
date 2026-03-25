from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import func

from backend.audit import log_action
from backend.database import get_db
from backend.dependencies import get_current_user
from backend.models import Product, Purchase, PurchaseItem, Stock, Supplier

router = APIRouter(prefix="/procurement", tags=["Procurement"])


@router.get("/supplier-comparison")
def supplier_comparison(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    suppliers = db.query(Supplier).order_by(Supplier.id.asc()).all()
    products = db.query(Product).order_by(Product.id.asc()).limit(100).all()

    rows = []
    for product in products:
        for supplier in suppliers:
            base_cost = float(product.purchase_price or 0)
            # simple placeholder comparison model
            adjusted_cost = round(base_cost * (1 + (supplier.id - 1) * 0.02), 2) if base_cost else 0.0
            rows.append({
                "product_id": product.id,
                "part_number": product.part_number,
                "product_name": product.name,
                "supplier_id": supplier.id,
                "supplier_name": supplier.name,
                "estimated_unit_cost": adjusted_cost,
                "preferred": product.preferred_supplier_id == supplier.id,
            })
    return rows


@router.get("/draft-purchase-orders")
def draft_purchase_orders(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    stock_rows = {
        r.product_id: int(r.stock_qty or 0)
        for r in db.query(
            Stock.product_id.label("product_id"),
            func.coalesce(func.sum(Stock.quantity), 0).label("stock_qty"),
        ).group_by(Stock.product_id).all()
    }

    suppliers = {s.id: s for s in db.query(Supplier).all()}
    grouped = {}

    for product in db.query(Product).order_by(Product.id.asc()).all():
        current_stock = stock_rows.get(product.id, 0)
        reorder_min = int(product.reorder_min_qty or 10)
        reorder_target = int(product.reorder_target_qty or 20)

        if current_stock < reorder_min:
            qty = max(0, reorder_target - current_stock)
            supplier_id = product.preferred_supplier_id or (next(iter(suppliers.keys())) if suppliers else None)
            supplier_name = suppliers[supplier_id].name if supplier_id in suppliers else None

            grouped.setdefault(str(supplier_id), {
                "supplier_id": supplier_id,
                "supplier_name": supplier_name,
                "items": [],
                "estimated_total_cost": 0.0,
            })
            line_cost = float(product.purchase_price or 0) * qty
            grouped[str(supplier_id)]["items"].append({
                "product_id": product.id,
                "part_number": product.part_number,
                "name": product.name,
                "current_stock": current_stock,
                "reorder_min_qty": reorder_min,
                "reorder_target_qty": reorder_target,
                "recommended_qty": qty,
                "estimated_unit_cost": float(product.purchase_price or 0),
                "estimated_total_cost": round(line_cost, 2),
            })
            grouped[str(supplier_id)]["estimated_total_cost"] += line_cost

    result = []
    for _, draft in grouped.items():
        draft["estimated_total_cost"] = round(draft["estimated_total_cost"], 2)
        result.append(draft)

    return {"draft_orders": result, "count": len(result)}


@router.post("/apply-reorder-policy/{product_id}")
def apply_reorder_policy(
    product_id: int,
    payload: dict,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    product = db.query(Product).filter(Product.id == product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")

    if "reorder_min_qty" in payload:
        product.reorder_min_qty = int(payload["reorder_min_qty"])
    if "reorder_target_qty" in payload:
        product.reorder_target_qty = int(payload["reorder_target_qty"])
    if "preferred_supplier_id" in payload:
        product.preferred_supplier_id = payload["preferred_supplier_id"]

    db.commit()
    db.refresh(product)
    log_action(db, getattr(current_user, "username", None), "update_policy", "product", product.id, f"min={product.reorder_min_qty} target={product.reorder_target_qty}")
    db.commit()
    return {"message": "Policy updated"}
