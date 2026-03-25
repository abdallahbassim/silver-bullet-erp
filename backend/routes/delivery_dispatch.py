from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from backend.audit import log_action
from backend.database import get_db
from backend.dependencies import get_current_user
from backend.models import (
    Branch,
    Company,
    Customer,
    DeliveryDispatch,
    DeliveryDispatchItem,
    Product,
    Warehouse,
)
from backend.schemas import DeliveryDispatchCreate, DeliveryDispatchUpdate

router = APIRouter(prefix="/delivery-dispatch", tags=["Delivery Dispatch"])


@router.get("/")
def list_dispatches(
    status: str | None = None,
    customer_id: int | None = None,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    q = db.query(DeliveryDispatch)
    if status:
        q = q.filter(DeliveryDispatch.status == status)
    if customer_id is not None:
        q = q.filter(DeliveryDispatch.customer_id == customer_id)

    rows = q.order_by(DeliveryDispatch.id.desc()).all()
    items = db.query(DeliveryDispatchItem).all()
    by_dispatch = {}
    for item in items:
        by_dispatch.setdefault(item.dispatch_id, []).append(item)

    return [
        {
            "id": r.id,
            "dispatch_code": r.dispatch_code,
            "customer_id": r.customer_id,
            "company_id": r.company_id,
            "branch_id": r.branch_id,
            "warehouse_id": r.warehouse_id,
            "delivery_address": r.delivery_address,
            "scheduled_date": r.scheduled_date.isoformat() if r.scheduled_date else None,
            "driver_name": r.driver_name,
            "vehicle_reference": r.vehicle_reference,
            "route_notes": r.route_notes,
            "proof_of_delivery": r.proof_of_delivery,
            "status": r.status,
            "total_amount": float(r.total_amount or 0),
            "notes": r.notes,
            "created_at": r.created_at.isoformat() if r.created_at else None,
            "items": [
                {
                    "id": x.id,
                    "product_id": x.product_id,
                    "quantity": float(x.quantity or 0),
                    "unit_price": float(x.unit_price or 0),
                    "line_total": float(x.line_total or 0),
                    "notes": x.notes,
                }
                for x in by_dispatch.get(r.id, [])
            ],
        }
        for r in rows
    ]


@router.post("/")
def create_dispatch(
    data: DeliveryDispatchCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    if db.query(DeliveryDispatch).filter(DeliveryDispatch.dispatch_code == data.dispatch_code).first():
        raise HTTPException(status_code=400, detail="dispatch_code already exists")
    if data.customer_id and not db.query(Customer).filter(Customer.id == data.customer_id).first():
        raise HTTPException(status_code=404, detail="Customer not found")
    if data.company_id and not db.query(Company).filter(Company.id == data.company_id).first():
        raise HTTPException(status_code=404, detail="Company not found")
    if data.branch_id and not db.query(Branch).filter(Branch.id == data.branch_id).first():
        raise HTTPException(status_code=404, detail="Branch not found")
    if data.warehouse_id and not db.query(Warehouse).filter(Warehouse.id == data.warehouse_id).first():
        raise HTTPException(status_code=404, detail="Warehouse not found")
    if not data.items:
        raise HTTPException(status_code=400, detail="At least one dispatch item is required")

    row = DeliveryDispatch(
        dispatch_code=data.dispatch_code,
        customer_id=data.customer_id,
        company_id=data.company_id,
        branch_id=data.branch_id,
        warehouse_id=data.warehouse_id,
        delivery_address=data.delivery_address,
        scheduled_date=data.scheduled_date,
        driver_name=data.driver_name,
        vehicle_reference=data.vehicle_reference,
        route_notes=data.route_notes,
        status="planned",
        notes=data.notes,
    )
    db.add(row)
    db.flush()

    total_amount = 0
    for item in data.items:
        if not db.query(Product).filter(Product.id == item.product_id).first():
            raise HTTPException(status_code=404, detail=f"Product not found: {item.product_id}")
        qty = float(item.quantity or 0)
        unit_price = float(item.unit_price or 0)
        line_total = qty * unit_price
        total_amount += line_total
        db.add(DeliveryDispatchItem(
            dispatch_id=row.id,
            product_id=item.product_id,
            quantity=qty,
            unit_price=unit_price,
            line_total=line_total,
            notes=item.notes,
        ))

    row.total_amount = total_amount
    db.commit()
    db.refresh(row)
    log_action(db, getattr(current_user, "username", None), "create", "delivery_dispatch", row.id, row.dispatch_code)
    db.commit()
    return {"message": "Delivery dispatch created", "id": row.id}


@router.post("/{dispatch_id}/update")
def update_dispatch(
    dispatch_id: int,
    data: DeliveryDispatchUpdate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    row = db.query(DeliveryDispatch).filter(DeliveryDispatch.id == dispatch_id).first()
    if not row:
        raise HTTPException(status_code=404, detail="Dispatch not found")
    payload = data.model_dump(exclude_unset=True)
    for key, value in payload.items():
        setattr(row, key, value)
    db.commit()
    log_action(db, getattr(current_user, "username", None), "update", "delivery_dispatch", row.id, row.status)
    db.commit()
    return {"message": "Delivery dispatch updated", "id": row.id}


@router.get("/summary")
def dispatch_summary(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    rows = db.query(DeliveryDispatch).all()
    return {
        "dispatches_count": len(rows),
        "planned_count": sum(1 for r in rows if r.status == "planned"),
        "assigned_count": sum(1 for r in rows if r.status == "assigned"),
        "in_transit_count": sum(1 for r in rows if r.status == "in_transit"),
        "delivered_count": sum(1 for r in rows if r.status == "delivered"),
        "failed_count": sum(1 for r in rows if r.status == "failed"),
        "cancelled_count": sum(1 for r in rows if r.status == "cancelled"),
        "total_amount": sum(float(r.total_amount or 0) for r in rows),
    }
