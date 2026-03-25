from datetime import datetime, timedelta
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from backend.audit import log_action
from backend.database import get_db
from backend.dependencies import get_current_user
from backend.models import ContractRecord, FleetVehicle, Product, Sale, SystemNotification
from backend.schemas import SystemNotificationCreate, SystemNotificationUpdate

router = APIRouter(prefix="/smart-notifications", tags=["Smart Notifications"])


@router.get("/")
def list_notifications(
    unread_only: bool = False,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    q = db.query(SystemNotification)
    current_id = getattr(current_user, "id", None)
    if current_id:
        q = q.filter((SystemNotification.user_id == current_id) | (SystemNotification.user_id == None))
    if unread_only:
        q = q.filter(SystemNotification.is_read == False)
    rows = q.order_by(SystemNotification.id.desc()).all()
    return [
        {
            "id": r.id,
            "user_id": r.user_id,
            "notification_type": r.notification_type,
            "title": r.title,
            "message": r.message,
            "reference_type": r.reference_type,
            "reference_id": r.reference_id,
            "priority": r.priority,
            "is_read": r.is_read,
            "created_at": r.created_at.isoformat() if r.created_at else None,
        }
        for r in rows
    ]


@router.post("/")
def create_notification(
    data: SystemNotificationCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    row = SystemNotification(**data.model_dump())
    db.add(row)
    db.commit()
    db.refresh(row)
    log_action(db, getattr(current_user, "username", None), "create", "system_notification", row.id, row.notification_type)
    db.commit()
    return {"message": "Notification created", "id": row.id}


@router.post("/{notification_id}/update")
def update_notification(
    notification_id: int,
    data: SystemNotificationUpdate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    row = db.query(SystemNotification).filter(SystemNotification.id == notification_id).first()
    if not row:
        raise HTTPException(status_code=404, detail="Notification not found")
    payload = data.model_dump(exclude_unset=True)
    for key, value in payload.items():
        setattr(row, key, value)
    db.commit()
    log_action(db, getattr(current_user, "username", None), "update", "system_notification", row.id, row.notification_type)
    db.commit()
    return {"message": "Notification updated", "id": row.id}


@router.post("/generate")
def generate_notifications(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    created = 0
    now = datetime.utcnow()
    soon = now + timedelta(days=30)
    current_id = getattr(current_user, "id", None)

    products = db.query(Product).all()
    for p in products:
        min_qty = float(getattr(p, "reorder_min_qty", 0) or 0)
        qty = float(getattr(p, "quantity", 0) or 0)
        if min_qty > 0 and qty <= min_qty:
            db.add(SystemNotification(
                user_id=current_id,
                notification_type="low_stock",
                title=f"Low stock: {getattr(p, 'name', 'Product')}",
                message=f"Product {getattr(p, 'part_number', '')} is at {qty}, reorder minimum is {min_qty}.",
                reference_type="product",
                reference_id=p.id,
                priority="high",
            ))
            created += 1

    for c in db.query(ContractRecord).all():
        if c.end_date and now <= c.end_date <= soon:
            db.add(SystemNotification(
                user_id=current_id,
                notification_type="contract_expiry",
                title=f"Contract renewal due: {c.contract_number}",
                message=f"Contract {c.title} expires on {c.end_date.date().isoformat()}.",
                reference_type="contract",
                reference_id=c.id,
                priority="high",
            ))
            created += 1

    for v in db.query(FleetVehicle).all():
        if v.insurance_expiry and now <= v.insurance_expiry <= soon:
            db.add(SystemNotification(
                user_id=current_id,
                notification_type="fleet_alert",
                title=f"Insurance expiry: {v.vehicle_code}",
                message=f"Vehicle insurance expires on {v.insurance_expiry.date().isoformat()}.",
                reference_type="fleet_vehicle",
                reference_id=v.id,
                priority="high",
            ))
            created += 1
        if v.license_expiry and now <= v.license_expiry <= soon:
            db.add(SystemNotification(
                user_id=current_id,
                notification_type="fleet_alert",
                title=f"License expiry: {v.vehicle_code}",
                message=f"Vehicle license expires on {v.license_expiry.date().isoformat()}.",
                reference_type="fleet_vehicle",
                reference_id=v.id,
                priority="high",
            ))
            created += 1

    for s in db.query(Sale).all():
        total = float(getattr(s, "total_amount", getattr(s, "total", 0)) or 0)
        paid = float(getattr(s, "paid_amount", 0) or 0)
        created_at = getattr(s, "created_at", None)
        if total > paid and created_at and created_at <= now - timedelta(days=30):
            db.add(SystemNotification(
                user_id=current_id,
                notification_type="overdue_invoice",
                title=f"Overdue invoice #{s.id}",
                message=f"Invoice #{s.id} has outstanding amount {round(total - paid, 2)}.",
                reference_type="sale",
                reference_id=s.id,
                priority="urgent",
            ))
            created += 1

    db.commit()
    return {"message": "Notifications generated", "created_count": created}


@router.get("/summary")
def notification_summary(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    q = db.query(SystemNotification)
    current_id = getattr(current_user, "id", None)
    if current_id:
        q = q.filter((SystemNotification.user_id == current_id) | (SystemNotification.user_id == None))
    rows = q.all()
    return {
        "notifications_count": len(rows),
        "unread_count": sum(1 for r in rows if not r.is_read),
        "urgent_count": sum(1 for r in rows if r.priority == "urgent"),
        "high_count": sum(1 for r in rows if r.priority == "high"),
        "low_stock_count": sum(1 for r in rows if r.notification_type == "low_stock"),
        "contract_expiry_count": sum(1 for r in rows if r.notification_type == "contract_expiry"),
        "overdue_invoice_count": sum(1 for r in rows if r.notification_type == "overdue_invoice"),
        "fleet_alert_count": sum(1 for r in rows if r.notification_type == "fleet_alert"),
    }
