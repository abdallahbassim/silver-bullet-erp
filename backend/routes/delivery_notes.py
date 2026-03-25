from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from backend.audit import log_action
from backend.database import get_db
from backend.dependencies import get_current_user
from backend.models import Customer, DeliveryNote, DeliveryNoteItem, Product, Sale, SalesOrder, StockMovement
from backend.schemas import DeliveryNoteCreate, DeliveryNoteUpdate

router = APIRouter(prefix="/delivery-notes", tags=["Delivery Notes"])


@router.get("/")
def list_delivery_notes(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    rows = db.query(DeliveryNote).order_by(DeliveryNote.id.desc()).all()
    items = db.query(DeliveryNoteItem).all()
    by_note = {}
    for item in items:
        by_note.setdefault(item.delivery_note_id, []).append(item)
    return [
        {
            "id": r.id,
            "sales_order_id": r.sales_order_id,
            "sale_id": r.sale_id,
            "customer_id": r.customer_id,
            "warehouse_id": r.warehouse_id,
            "status": r.status,
            "driver_name": r.driver_name,
            "vehicle_info": r.vehicle_info,
            "address": r.address,
            "notes": r.notes,
            "created_at": r.created_at.isoformat() if r.created_at else None,
            "delivered_at": r.delivered_at.isoformat() if r.delivered_at else None,
            "items": [
                {"id": i.id, "product_id": i.product_id, "quantity": i.quantity}
                for i in by_note.get(r.id, [])
            ],
        }
        for r in rows
    ]


@router.post("/")
def create_delivery_note(
    data: DeliveryNoteCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    customer = db.query(Customer).filter(Customer.id == data.customer_id).first()
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")
    if not data.items:
        raise HTTPException(status_code=400, detail="At least one item is required")

    if data.sales_order_id:
        if not db.query(SalesOrder).filter(SalesOrder.id == data.sales_order_id).first():
            raise HTTPException(status_code=404, detail="Sales order not found")
    if data.sale_id:
        if not db.query(Sale).filter(Sale.id == data.sale_id).first():
            raise HTTPException(status_code=404, detail="Sale not found")

    note = DeliveryNote(
        sales_order_id=data.sales_order_id,
        sale_id=data.sale_id,
        customer_id=data.customer_id,
        warehouse_id=data.warehouse_id,
        status="draft",
        driver_name=data.driver_name,
        vehicle_info=data.vehicle_info,
        address=data.address,
        notes=data.notes,
    )
    db.add(note)
    db.flush()

    for item in data.items:
        product = db.query(Product).filter(Product.id == item.product_id).first()
        if not product:
            raise HTTPException(status_code=404, detail=f"Product {item.product_id} not found")
        db.add(DeliveryNoteItem(
            delivery_note_id=note.id,
            product_id=item.product_id,
            quantity=item.quantity,
        ))

    db.commit()
    db.refresh(note)
    log_action(db, getattr(current_user, "username", None), "create", "delivery_note", note.id, note.status)
    db.commit()
    return {"message": "Delivery note created", "id": note.id}


@router.post("/{delivery_note_id}/update")
def update_delivery_note(
    delivery_note_id: int,
    data: DeliveryNoteUpdate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    row = db.query(DeliveryNote).filter(DeliveryNote.id == delivery_note_id).first()
    if not row:
        raise HTTPException(status_code=404, detail="Delivery note not found")

    payload = data.model_dump(exclude_unset=True)
    for key, value in payload.items():
        setattr(row, key, value)

    if payload.get("status") == "delivered":
        row.delivered_at = datetime.utcnow()

    db.commit()
    log_action(db, getattr(current_user, "username", None), "update", "delivery_note", row.id, row.status)
    db.commit()
    return {"message": "Delivery note updated", "id": row.id}


@router.post("/{delivery_note_id}/assign-driver")
def assign_driver(
    delivery_note_id: int,
    payload: dict,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    row = db.query(DeliveryNote).filter(DeliveryNote.id == delivery_note_id).first()
    if not row:
        raise HTTPException(status_code=404, detail="Delivery note not found")
    row.driver_name = payload.get("driver_name")
    row.vehicle_info = payload.get("vehicle_info")
    row.status = "assigned"
    db.commit()
    return {"message": "Driver assigned", "id": row.id}


@router.post("/{delivery_note_id}/mark-in-transit")
def mark_in_transit(
    delivery_note_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    row = db.query(DeliveryNote).filter(DeliveryNote.id == delivery_note_id).first()
    if not row:
        raise HTTPException(status_code=404, detail="Delivery note not found")
    row.status = "in_transit"
    db.commit()
    return {"message": "Delivery marked in transit", "id": row.id}


@router.post("/{delivery_note_id}/mark-delivered")
def mark_delivered(
    delivery_note_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    row = db.query(DeliveryNote).filter(DeliveryNote.id == delivery_note_id).first()
    if not row:
        raise HTTPException(status_code=404, detail="Delivery note not found")
    row.status = "delivered"
    row.delivered_at = datetime.utcnow()
    db.commit()
    return {"message": "Delivery marked delivered", "id": row.id}
