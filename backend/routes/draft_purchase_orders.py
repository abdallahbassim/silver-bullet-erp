from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from backend.audit import log_action
from backend.database import get_db
from backend.dependencies import get_current_user
from backend.models import DraftPurchaseOrder, DraftPurchaseOrderItem, Product, Purchase, PurchaseItem, Stock, StockMovement, Supplier, Warehouse
from backend.schemas import DraftPurchaseOrderCreate

router = APIRouter(prefix="/draft-purchase-orders", tags=["Draft Purchase Orders"])


@router.get("/")
def list_drafts(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    drafts = db.query(DraftPurchaseOrder).order_by(DraftPurchaseOrder.id.desc()).all()
    items = db.query(DraftPurchaseOrderItem).all()
    by_draft = {}
    for item in items:
        by_draft.setdefault(item.draft_purchase_order_id, []).append(item)
    return [
        {
            "id": d.id,
            "supplier_id": d.supplier_id,
            "warehouse_id": d.warehouse_id,
            "status": d.status,
            "notes": d.notes,
            "total_estimated_cost": d.total_estimated_cost,
            "created_at": d.created_at.isoformat() if d.created_at else None,
            "items": [
                {
                    "id": x.id,
                    "product_id": x.product_id,
                    "quantity": x.quantity,
                    "estimated_unit_cost": x.estimated_unit_cost,
                    "estimated_total_cost": x.estimated_total_cost,
                }
                for x in by_draft.get(d.id, [])
            ]
        }
        for d in drafts
    ]


@router.post("/")
def create_draft(
    data: DraftPurchaseOrderCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    total = 0.0
    draft = DraftPurchaseOrder(
        supplier_id=data.supplier_id,
        warehouse_id=data.warehouse_id,
        notes=data.notes,
        status="draft",
        total_estimated_cost=0,
    )
    db.add(draft)
    db.flush()

    for item in data.items:
        product = db.query(Product).filter(Product.id == item.product_id).first()
        if not product:
            raise HTTPException(status_code=404, detail=f"Product {item.product_id} not found")
        line_total = float(item.quantity) * float(item.estimated_unit_cost)
        total += line_total
        db.add(DraftPurchaseOrderItem(
            draft_purchase_order_id=draft.id,
            product_id=item.product_id,
            quantity=item.quantity,
            estimated_unit_cost=float(item.estimated_unit_cost),
            estimated_total_cost=line_total,
        ))

    draft.total_estimated_cost = total
    db.commit()
    db.refresh(draft)
    log_action(db, getattr(current_user, "username", None), "create", "draft_purchase_order", draft.id, draft.notes)
    db.commit()
    return {"message": "Draft purchase order created", "id": draft.id}


@router.post("/from-suggestions")
def create_from_suggestions(
    payload: dict,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    supplier_id = payload.get("supplier_id")
    warehouse_id = payload.get("warehouse_id")
    notes = payload.get("notes")
    items = payload.get("items") or []
    if not items:
        raise HTTPException(status_code=400, detail="items are required")
    draft_data = DraftPurchaseOrderCreate(
        supplier_id=supplier_id,
        warehouse_id=warehouse_id,
        notes=notes,
        items=items,
    )
    return create_draft(draft_data, db, current_user)


@router.post("/{draft_id}/approve")
def approve_draft(
    draft_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    draft = db.query(DraftPurchaseOrder).filter(DraftPurchaseOrder.id == draft_id).first()
    if not draft:
        raise HTTPException(status_code=404, detail="Draft not found")
    draft.status = "approved"
    db.commit()
    log_action(db, getattr(current_user, "username", None), "approve", "draft_purchase_order", draft.id, draft.notes)
    db.commit()
    return {"message": "Draft purchase order approved", "id": draft.id}


@router.post("/{draft_id}/convert")
def convert_to_purchase(
    draft_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    draft = db.query(DraftPurchaseOrder).filter(DraftPurchaseOrder.id == draft_id).first()
    if not draft:
        raise HTTPException(status_code=404, detail="Draft not found")
    if draft.status not in {"approved", "draft"}:
        raise HTTPException(status_code=400, detail="Draft cannot be converted")
    if not draft.supplier_id or not draft.warehouse_id:
        raise HTTPException(status_code=400, detail="supplier_id and warehouse_id are required")

    supplier = db.query(Supplier).filter(Supplier.id == draft.supplier_id).first()
    warehouse = db.query(Warehouse).filter(Warehouse.id == draft.warehouse_id).first()
    if not supplier or not warehouse:
        raise HTTPException(status_code=404, detail="Supplier or warehouse not found")

    items = db.query(DraftPurchaseOrderItem).filter(DraftPurchaseOrderItem.draft_purchase_order_id == draft.id).all()
    if not items:
        raise HTTPException(status_code=400, detail="Draft has no items")

    purchase = Purchase(
        supplier_id=draft.supplier_id,
        warehouse_id=draft.warehouse_id,
        paid_amount=0,
        payment_status="unpaid",
        total_amount=0,
    )
    db.add(purchase)
    db.flush()

    total = 0.0
    for item in items:
        line_total = float(item.quantity) * float(item.estimated_unit_cost)
        total += line_total
        db.add(PurchaseItem(
            purchase_id=purchase.id,
            product_id=item.product_id,
            quantity=item.quantity,
            unit_price=float(item.estimated_unit_cost),
            line_total=line_total,
        ))
        stock = db.query(Stock).filter(Stock.product_id == item.product_id, Stock.warehouse_id == draft.warehouse_id).first()
        if stock:
            stock.quantity += item.quantity
        else:
            db.add(Stock(product_id=item.product_id, warehouse_id=draft.warehouse_id, quantity=item.quantity))
        db.add(StockMovement(
            product_id=item.product_id,
            warehouse_id=draft.warehouse_id,
            movement_type="purchase",
            quantity=item.quantity,
            reference_type="purchase",
            reference_id=purchase.id,
            note=f"Converted from draft PO #{draft.id}",
        ))

    purchase.total_amount = total
    supplier.balance = float(supplier.balance or 0) + total
    draft.status = "converted"

    db.commit()
    log_action(db, getattr(current_user, "username", None), "convert", "draft_purchase_order", draft.id, f"purchase={purchase.id}")
    db.commit()
    return {"message": "Draft converted to purchase", "draft_id": draft.id, "purchase_id": purchase.id}
