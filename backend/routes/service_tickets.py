from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from backend.audit import log_action
from backend.database import get_db
from backend.dependencies import get_current_user
from backend.models import Customer, Product, ServiceTicket, ServiceTicketPart, Stock, StockMovement, Warranty
from backend.schemas import ServiceTicketCreate, ServiceTicketUpdate

router = APIRouter(prefix="/service-tickets", tags=["Service Tickets"])


@router.get("/")
def list_service_tickets(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    rows = db.query(ServiceTicket).order_by(ServiceTicket.id.desc()).all()
    parts = db.query(ServiceTicketPart).all()
    by_ticket = {}
    for part in parts:
        by_ticket.setdefault(part.service_ticket_id, []).append(part)
    return [
        {
            "id": r.id,
            "customer_id": r.customer_id,
            "warranty_id": r.warranty_id,
            "title": r.title,
            "issue_description": r.issue_description,
            "status": r.status,
            "technician_name": r.technician_name,
            "priority": r.priority,
            "opened_at": r.opened_at.isoformat() if r.opened_at else None,
            "closed_at": r.closed_at.isoformat() if r.closed_at else None,
            "parts": [
                {
                    "id": p.id,
                    "product_id": p.product_id,
                    "warehouse_id": p.warehouse_id,
                    "quantity": p.quantity,
                }
                for p in by_ticket.get(r.id, [])
            ],
        }
        for r in rows
    ]


@router.post("/")
def create_service_ticket(
    data: ServiceTicketCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    if not db.query(Customer).filter(Customer.id == data.customer_id).first():
        raise HTTPException(status_code=404, detail="Customer not found")
    if data.warranty_id and not db.query(Warranty).filter(Warranty.id == data.warranty_id).first():
        raise HTTPException(status_code=404, detail="Warranty not found")

    row = ServiceTicket(
        customer_id=data.customer_id,
        warranty_id=data.warranty_id,
        title=data.title,
        issue_description=data.issue_description,
        status="open",
        technician_name=data.technician_name,
        priority=data.priority,
    )
    db.add(row)
    db.flush()

    for part in data.parts:
        if not db.query(Product).filter(Product.id == part.product_id).first():
            raise HTTPException(status_code=404, detail=f"Product {part.product_id} not found")
        db.add(ServiceTicketPart(
            service_ticket_id=row.id,
            product_id=part.product_id,
            warehouse_id=part.warehouse_id,
            quantity=part.quantity,
        ))

    db.commit()
    db.refresh(row)
    log_action(db, getattr(current_user, "username", None), "create", "service_ticket", row.id, row.status)
    db.commit()
    return {"message": "Service ticket created", "id": row.id}


@router.post("/{ticket_id}/update")
def update_service_ticket(
    ticket_id: int,
    data: ServiceTicketUpdate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    row = db.query(ServiceTicket).filter(ServiceTicket.id == ticket_id).first()
    if not row:
        raise HTTPException(status_code=404, detail="Service ticket not found")

    payload = data.model_dump(exclude_unset=True)
    for key, value in payload.items():
        setattr(row, key, value)

    if payload.get("status") == "done":
        row.closed_at = datetime.utcnow()

    db.commit()
    log_action(db, getattr(current_user, "username", None), "update", "service_ticket", row.id, row.status)
    db.commit()
    return {"message": "Service ticket updated", "id": row.id}


@router.post("/{ticket_id}/consume-parts")
def consume_parts(
    ticket_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    row = db.query(ServiceTicket).filter(ServiceTicket.id == ticket_id).first()
    if not row:
        raise HTTPException(status_code=404, detail="Service ticket not found")

    parts = db.query(ServiceTicketPart).filter(ServiceTicketPart.service_ticket_id == row.id).all()
    if not parts:
        raise HTTPException(status_code=400, detail="No parts linked to this ticket")

    for part in parts:
        if part.warehouse_id is None:
            raise HTTPException(status_code=400, detail=f"Warehouse required for product {part.product_id}")
        stock = db.query(Stock).filter(
            Stock.product_id == part.product_id,
            Stock.warehouse_id == part.warehouse_id
        ).first()
        if not stock or int(stock.quantity or 0) < int(part.quantity or 0):
            raise HTTPException(status_code=400, detail=f"Not enough stock for product {part.product_id}")

        stock.quantity -= int(part.quantity or 0)
        db.add(StockMovement(
            product_id=part.product_id,
            warehouse_id=part.warehouse_id,
            movement_type="service",
            quantity=-int(part.quantity or 0),
            reference_type="service_ticket",
            reference_id=row.id,
            note=f"Consumed by service ticket #{row.id}",
        ))

    db.commit()
    return {"message": "Service parts consumed", "id": row.id}


@router.post("/from-warranty/{warranty_id}")
def create_from_warranty(
    warranty_id: int,
    payload: dict,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    warranty = db.query(Warranty).filter(Warranty.id == warranty_id).first()
    if not warranty:
        raise HTTPException(status_code=404, detail="Warranty not found")

    data = ServiceTicketCreate(
        customer_id=warranty.customer_id,
        warranty_id=warranty.id,
        title=payload.get("title") or f"Warranty service #{warranty.id}",
        issue_description=payload.get("issue_description"),
        priority=payload.get("priority") or "normal",
        technician_name=payload.get("technician_name"),
        parts=payload.get("parts") or [],
    )
    return create_service_ticket(data, db, current_user)
