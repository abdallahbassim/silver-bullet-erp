from datetime import datetime, timedelta
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from backend.audit import log_action
from backend.database import get_db
from backend.dependencies import get_current_user
from backend.models import (
    Branch,
    Company,
    Customer,
    EquipmentInstalledPart,
    EquipmentSerial,
    Product,
)
from backend.schemas import EquipmentSerialCreate, EquipmentSerialUpdate

router = APIRouter(prefix="/equipment-tracking", tags=["Equipment Tracking"])


@router.get("/")
def list_equipment(
    ownership_status: str | None = None,
    customer_id: int | None = None,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    q = db.query(EquipmentSerial)
    if ownership_status:
        q = q.filter(EquipmentSerial.ownership_status == ownership_status)
    if customer_id is not None:
        q = q.filter(EquipmentSerial.customer_id == customer_id)

    rows = q.order_by(EquipmentSerial.id.desc()).all()
    parts = db.query(EquipmentInstalledPart).all()
    by_equipment = {}
    for p in parts:
        by_equipment.setdefault(p.equipment_id, []).append(p)

    return [
        {
            "id": r.id,
            "serial_number": r.serial_number,
            "machine_model": r.machine_model,
            "customer_id": r.customer_id,
            "company_id": r.company_id,
            "branch_id": r.branch_id,
            "ownership_status": r.ownership_status,
            "warranty_start": r.warranty_start.isoformat() if r.warranty_start else None,
            "warranty_end": r.warranty_end.isoformat() if r.warranty_end else None,
            "delivery_date": r.delivery_date.isoformat() if r.delivery_date else None,
            "notes": r.notes,
            "created_at": r.created_at.isoformat() if r.created_at else None,
            "installed_parts": [
                {
                    "id": x.id,
                    "product_id": x.product_id,
                    "installed_date": x.installed_date.isoformat() if x.installed_date else None,
                    "quantity": float(x.quantity or 0),
                    "source_type": x.source_type,
                    "source_id": x.source_id,
                    "notes": x.notes,
                }
                for x in by_equipment.get(r.id, [])
            ],
        }
        for r in rows
    ]


@router.post("/")
def create_equipment(
    data: EquipmentSerialCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    if db.query(EquipmentSerial).filter(EquipmentSerial.serial_number == data.serial_number).first():
        raise HTTPException(status_code=400, detail="serial_number already exists")
    if data.customer_id and not db.query(Customer).filter(Customer.id == data.customer_id).first():
        raise HTTPException(status_code=404, detail="Customer not found")
    if data.company_id and not db.query(Company).filter(Company.id == data.company_id).first():
        raise HTTPException(status_code=404, detail="Company not found")
    if data.branch_id and not db.query(Branch).filter(Branch.id == data.branch_id).first():
        raise HTTPException(status_code=404, detail="Branch not found")

    row = EquipmentSerial(
        serial_number=data.serial_number,
        machine_model=data.machine_model,
        customer_id=data.customer_id,
        company_id=data.company_id,
        branch_id=data.branch_id,
        ownership_status=data.ownership_status,
        warranty_start=data.warranty_start,
        warranty_end=data.warranty_end,
        delivery_date=data.delivery_date,
        notes=data.notes,
    )
    db.add(row)
    db.flush()

    for item in data.installed_parts:
        if not db.query(Product).filter(Product.id == item.product_id).first():
            raise HTTPException(status_code=404, detail=f"Product not found: {item.product_id}")
        db.add(EquipmentInstalledPart(
            equipment_id=row.id,
            product_id=item.product_id,
            installed_date=item.installed_date,
            quantity=float(item.quantity or 0),
            source_type=item.source_type,
            source_id=item.source_id,
            notes=item.notes,
        ))

    db.commit()
    db.refresh(row)
    log_action(db, getattr(current_user, "username", None), "create", "equipment_serial", row.id, row.serial_number)
    db.commit()
    return {"message": "Equipment serial created", "id": row.id}


@router.post("/{equipment_id}/update")
def update_equipment(
    equipment_id: int,
    data: EquipmentSerialUpdate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    row = db.query(EquipmentSerial).filter(EquipmentSerial.id == equipment_id).first()
    if not row:
        raise HTTPException(status_code=404, detail="Equipment not found")
    payload = data.model_dump(exclude_unset=True)
    for key, value in payload.items():
        setattr(row, key, value)
    db.commit()
    log_action(db, getattr(current_user, "username", None), "update", "equipment_serial", row.id, row.ownership_status)
    db.commit()
    return {"message": "Equipment updated", "id": row.id}


@router.get("/warranty-alerts")
def warranty_alerts(
    within_days: int = 30,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    now = datetime.utcnow()
    limit = now + timedelta(days=int(within_days or 30))
    rows = db.query(EquipmentSerial).all()
    return [
        {
            "equipment_id": r.id,
            "serial_number": r.serial_number,
            "machine_model": r.machine_model,
            "customer_id": r.customer_id,
            "warranty_end": r.warranty_end.isoformat() if r.warranty_end else None,
        }
        for r in rows
        if r.warranty_end and now <= r.warranty_end <= limit
    ]


@router.get("/summary")
def equipment_summary(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    rows = db.query(EquipmentSerial).all()
    parts = db.query(EquipmentInstalledPart).all()
    now = datetime.utcnow()
    return {
        "equipment_count": len(rows),
        "active_count": sum(1 for r in rows if r.ownership_status == "active"),
        "in_service_count": sum(1 for r in rows if r.ownership_status == "in_service"),
        "retired_count": sum(1 for r in rows if r.ownership_status == "retired"),
        "warranty_active_count": sum(1 for r in rows if r.warranty_end and r.warranty_end >= now),
        "installed_parts_count": len(parts),
    }
