from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from backend.audit import log_action
from backend.database import get_db
from backend.dependencies import get_current_user
from backend.models import ServiceOrder, TechnicianMobileTask
from backend.schemas import TechnicianMobileTaskCreate, TechnicianMobileTaskUpdate

router = APIRouter(prefix="/mobile-technician", tags=["Mobile Technician"])


@router.get("/tasks")
def list_tasks(
    technician_name: str | None = None,
    status: str | None = None,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    q = db.query(TechnicianMobileTask)
    if technician_name:
        q = q.filter(TechnicianMobileTask.technician_name == technician_name)
    if status:
        q = q.filter(TechnicianMobileTask.status == status)
    rows = q.order_by(TechnicianMobileTask.id.desc()).all()
    return [
        {
            "id": r.id,
            "task_code": r.task_code,
            "service_order_id": r.service_order_id,
            "technician_name": r.technician_name,
            "title": r.title,
            "description": r.description,
            "location_text": r.location_text,
            "checkin_time": r.checkin_time.isoformat() if r.checkin_time else None,
            "checkout_time": r.checkout_time.isoformat() if r.checkout_time else None,
            "status": r.status,
            "completion_notes": r.completion_notes,
            "created_at": r.created_at.isoformat() if r.created_at else None,
        }
        for r in rows
    ]


@router.post("/tasks")
def create_task(
    data: TechnicianMobileTaskCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    if db.query(TechnicianMobileTask).filter(TechnicianMobileTask.task_code == data.task_code).first():
        raise HTTPException(status_code=400, detail="task_code already exists")
    if data.service_order_id and not db.query(ServiceOrder).filter(ServiceOrder.id == data.service_order_id).first():
        raise HTTPException(status_code=404, detail="Service order not found")

    row = TechnicianMobileTask(
        task_code=data.task_code,
        service_order_id=data.service_order_id,
        technician_name=data.technician_name,
        title=data.title,
        description=data.description,
        location_text=data.location_text,
        status="assigned",
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    log_action(db, getattr(current_user, "username", None), "create", "technician_mobile_task", row.id, row.task_code)
    db.commit()
    return {"message": "Technician task created", "id": row.id}


@router.post("/tasks/{task_id}/update")
def update_task(
    task_id: int,
    data: TechnicianMobileTaskUpdate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    row = db.query(TechnicianMobileTask).filter(TechnicianMobileTask.id == task_id).first()
    if not row:
        raise HTTPException(status_code=404, detail="Task not found")

    payload = data.model_dump(exclude_unset=True)
    for key, value in payload.items():
        setattr(row, key, value)

    if payload.get("status") == "on_site" and not row.checkin_time:
        row.checkin_time = datetime.utcnow()
    if payload.get("status") == "completed" and not row.checkout_time:
        row.checkout_time = datetime.utcnow()

    db.commit()
    log_action(db, getattr(current_user, "username", None), "update", "technician_mobile_task", row.id, row.status)
    db.commit()
    return {"message": "Technician task updated", "id": row.id}


@router.get("/summary")
def summary(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    rows = db.query(TechnicianMobileTask).all()
    return {
        "tasks_count": len(rows),
        "assigned_count": sum(1 for r in rows if r.status == "assigned"),
        "accepted_count": sum(1 for r in rows if r.status == "accepted"),
        "on_site_count": sum(1 for r in rows if r.status == "on_site"),
        "paused_count": sum(1 for r in rows if r.status == "paused"),
        "completed_count": sum(1 for r in rows if r.status == "completed"),
        "cancelled_count": sum(1 for r in rows if r.status == "cancelled"),
    }
