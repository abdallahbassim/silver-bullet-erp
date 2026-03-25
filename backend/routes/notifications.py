from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from backend.database import get_db
from backend.dependencies import get_current_user
from backend.models import Notification, Product, Stock, TransferRequest
from backend.schemas import NotificationResponse

router = APIRouter(prefix="/notifications", tags=["Notifications"])


def ensure_system_notifications(db: Session, user_id: int):
    low_stock_count = 0
    rows = db.query(Stock).all()
    for stock in rows:
        if int(stock.quantity or 0) <= 3:
            low_stock_count += 1
    if low_stock_count:
        exists = db.query(Notification).filter(
            Notification.user_id == user_id,
            Notification.category == "low_stock",
            Notification.is_read == False,
        ).first()
        if not exists:
            db.add(Notification(
                user_id=user_id,
                title="Low stock alert",
                message=f"{low_stock_count} stock items are low or nearly empty.",
                category="low_stock",
                is_read=False,
            ))

    pending_transfers = db.query(TransferRequest).filter(TransferRequest.status == "pending").count()
    if pending_transfers:
        exists = db.query(Notification).filter(
            Notification.user_id == user_id,
            Notification.category == "pending_transfer",
            Notification.is_read == False,
        ).first()
        if not exists:
            db.add(Notification(
                user_id=user_id,
                title="Pending transfer approvals",
                message=f"{pending_transfers} transfer requests are waiting for action.",
                category="pending_transfer",
                is_read=False,
            ))
    db.commit()


@router.get("/", response_model=list[NotificationResponse])
def list_notifications(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    ensure_system_notifications(db, current_user.id)
    return (
        db.query(Notification)
        .filter(Notification.user_id == current_user.id)
        .order_by(Notification.id.desc())
        .all()
    )


@router.get("/unread-count")
def unread_count(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    ensure_system_notifications(db, current_user.id)
    count = (
        db.query(Notification)
        .filter(Notification.user_id == current_user.id, Notification.is_read == False)
        .count()
    )
    return {"count": count}


@router.post("/read/{notification_id}")
def mark_as_read(
    notification_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    row = (
        db.query(Notification)
        .filter(Notification.id == notification_id, Notification.user_id == current_user.id)
        .first()
    )
    if not row:
        raise HTTPException(status_code=404, detail="Notification not found")
    row.is_read = True
    db.commit()
    return {"message": "Notification marked as read"}


@router.post("/read-all")
def mark_all_as_read(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    rows = db.query(Notification).filter(Notification.user_id == current_user.id, Notification.is_read == False).all()
    for row in rows:
        row.is_read = True
    db.commit()
    return {"message": "All notifications marked as read", "count": len(rows)}


@router.post("/create-sample")
def create_sample_notification(
    payload: dict,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    row = Notification(
        user_id=current_user.id,
        title=payload.get("title") or "Sample notification",
        message=payload.get("message") or "This is a test notification.",
        category=payload.get("category") or "manual",
        is_read=False,
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    return {"message": "Notification created", "id": row.id}
