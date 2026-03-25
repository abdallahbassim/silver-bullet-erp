from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from backend.audit import log_action
from backend.database import get_db
from backend.dependencies import get_current_user
from backend.models import (
    Branch,
    Company,
    Customer,
    Product,
    ServiceOrder,
    ServiceOrderLabor,
    ServiceOrderPart,
)
from backend.schemas import ServiceOrderCreate, ServiceOrderUpdate
from backend.utils.validators import require_positive, require_not_empty

router = APIRouter(prefix="/service-orders", tags=["Service Orders"])


@router.get("/")
def list_service_orders(
    status: str | None = None,
    customer_id: int | None = None,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    q = db.query(ServiceOrder)
    if status:
        q = q.filter(ServiceOrder.status == status)
    if customer_id is not None:
        q = q.filter(ServiceOrder.customer_id == customer_id)

    rows = q.order_by(ServiceOrder.id.desc()).all()
    parts = db.query(ServiceOrderPart).all()
    labor = db.query(ServiceOrderLabor).all()

    parts_by_order = {}
    for p in parts:
        parts_by_order.setdefault(p.service_order_id, []).append(p)

    labor_by_order = {}
    for l in labor:
        labor_by_order.setdefault(l.service_order_id, []).append(l)

    return [
        {
            "id": r.id,
            "service_code": r.service_code,
            "customer_id": r.customer_id,
            "company_id": r.company_id,
            "branch_id": r.branch_id,
            "machine_model": r.machine_model,
            "serial_number": r.serial_number,
            "complaint": r.complaint,
            "diagnosis": r.diagnosis,
            "assigned_technician": r.assigned_technician,
            "status": r.status,
            "estimated_cost": float(r.estimated_cost or 0),
            "actual_cost": float(r.actual_cost or 0),
            "warranty_status": r.warranty_status,
            "notes": r.notes,
            "created_at": r.created_at.isoformat() if r.created_at else None,
            "parts": [
                {
                    "id": x.id,
                    "product_id": x.product_id,
                    "quantity": float(x.quantity or 0),
                    "unit_cost": float(x.unit_cost or 0),
                    "line_total": float(x.line_total or 0),
                    "notes": x.notes,
                }
                for x in parts_by_order.get(r.id, [])
            ],
            "labor": [
                {
                    "id": x.id,
                    "labor_title": x.labor_title,
                    "hours": float(x.hours or 0),
                    "hourly_rate": float(x.hourly_rate or 0),
                    "line_total": float(x.line_total or 0),
                    "technician_name": x.technician_name,
                    "notes": x.notes,
                }
                for x in labor_by_order.get(r.id, [])
            ],
        }
        for r in rows
    ]


@router.post("/")
def create_service_order(
    data: ServiceOrderCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    if db.query(ServiceOrder).filter(ServiceOrder.service_code == data.service_code).first():
        raise HTTPException(status_code=400, detail="service_code already exists")
    if data.customer_id and not db.query(Customer).filter(Customer.id == data.customer_id).first():
        raise HTTPException(status_code=404, detail="Customer not found")
    if data.company_id and not db.query(Company).filter(Company.id == data.company_id).first():
        raise HTTPException(status_code=404, detail="Company not found")
    if data.branch_id and not db.query(Branch).filter(Branch.id == data.branch_id).first():
        raise HTTPException(status_code=404, detail="Branch not found")

    require_not_empty(data.service_code, 'service_code')
    require_positive(data.estimated_cost, 'estimated_cost')

    row = ServiceOrder(
        service_code=data.service_code,
        customer_id=data.customer_id,
        company_id=data.company_id,
        branch_id=data.branch_id,
        machine_model=data.machine_model,
        serial_number=data.serial_number,
        complaint=data.complaint,
        diagnosis=data.diagnosis,
        assigned_technician=data.assigned_technician,
        status="open",
        estimated_cost=float(data.estimated_cost or 0),
        actual_cost=0,
        warranty_status=data.warranty_status,
        notes=data.notes,
    )
    db.add(row)
    db.flush()

    actual_cost = 0

    for item in data.parts:
        if not db.query(Product).filter(Product.id == item.product_id).first():
            raise HTTPException(status_code=404, detail=f"Product not found: {item.product_id}")
        qty = float(item.quantity or 0)
        unit_cost = float(item.unit_cost or 0)
        line_total = qty * unit_cost
        actual_cost += line_total
        db.add(ServiceOrderPart(
            service_order_id=row.id,
            product_id=item.product_id,
            quantity=qty,
            unit_cost=unit_cost,
            line_total=line_total,
            notes=item.notes,
        ))

    for item in data.labor:
        hours = float(item.hours or 0)
        hourly_rate = float(item.hourly_rate or 0)
        line_total = hours * hourly_rate
        actual_cost += line_total
        db.add(ServiceOrderLabor(
            service_order_id=row.id,
            labor_title=item.labor_title,
            hours=hours,
            hourly_rate=hourly_rate,
            line_total=line_total,
            technician_name=item.technician_name,
            notes=item.notes,
        ))

    row.actual_cost = actual_cost
    db.commit()
    db.refresh(row)
    log_action(db, getattr(current_user, "username", None), "create", "service_order", row.id, row.service_code)
    db.commit()
    return {"message": "Service order created", "id": row.id}


@router.post("/{service_id}/update")
def update_service_order(
    service_id: int,
    data: ServiceOrderUpdate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    row = db.query(ServiceOrder).filter(ServiceOrder.id == service_id).first()
    if not row:
        raise HTTPException(status_code=404, detail="Service order not found")
    payload = data.model_dump(exclude_unset=True)
    for key, value in payload.items():
        setattr(row, key, value)
    db.commit()
    log_action(db, getattr(current_user, "username", None), "update", "service_order", row.id, row.status)
    db.commit()
    return {"message": "Service order updated", "id": row.id}


@router.get("/summary")
def service_order_summary(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    rows = db.query(ServiceOrder).all()
    return {
        "service_orders_count": len(rows),
        "open_count": sum(1 for r in rows if r.status == "open"),
        "in_progress_count": sum(1 for r in rows if r.status == "in_progress"),
        "waiting_parts_count": sum(1 for r in rows if r.status == "waiting_parts"),
        "completed_count": sum(1 for r in rows if r.status == "completed"),
        "delivered_count": sum(1 for r in rows if r.status == "delivered"),
        "cancelled_count": sum(1 for r in rows if r.status == "cancelled"),
        "estimated_total": sum(float(r.estimated_cost or 0) for r in rows),
        "actual_total": sum(float(r.actual_cost or 0) for r in rows),
    }
