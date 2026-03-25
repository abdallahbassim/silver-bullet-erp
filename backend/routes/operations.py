from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from backend.audit import log_action
from backend.database import get_db
from backend.dependencies import get_current_user, require_roles
from backend.models import Attendance, Employee, LeaveRequest, TaskItem
from backend.schemas import (
    AttendanceCreate,
    AttendanceResponse,
    LeaveRequestCreate,
    LeaveRequestResponse,
    LeaveRequestUpdate,
    TaskItemCreate,
    TaskItemResponse,
    TaskItemUpdate,
)

router = APIRouter(prefix="/operations", tags=["Operations"])


@router.post("/attendance", response_model=AttendanceResponse)
def create_attendance(
    data: AttendanceCreate,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("Admin", "Manager")),
):
    employee = db.query(Employee).filter(Employee.id == data.employee_id).first()
    if not employee:
        raise HTTPException(status_code=404, detail="Employee not found")

    attendance_date = datetime.fromisoformat(data.attendance_date) if data.attendance_date else datetime.utcnow()

    row = Attendance(
        employee_id=data.employee_id,
        attendance_date=attendance_date,
        check_in=data.check_in,
        check_out=data.check_out,
        status=data.status,
        overtime_hours=data.overtime_hours,
        note=data.note,
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    log_action(db, getattr(current_user, "username", None), "create", "attendance", row.id, f"Employee {data.employee_id}")
    db.commit()
    return row


@router.get("/attendance", response_model=list[AttendanceResponse])
def get_attendance(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    return db.query(Attendance).order_by(Attendance.id.desc()).all()


@router.post("/leave-requests", response_model=LeaveRequestResponse)
def create_leave_request(
    data: LeaveRequestCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    employee = db.query(Employee).filter(Employee.id == data.employee_id).first()
    if not employee:
        raise HTTPException(status_code=404, detail="Employee not found")

    row = LeaveRequest(**data.model_dump(), status="pending")
    db.add(row)
    db.commit()
    db.refresh(row)
    log_action(db, getattr(current_user, "username", None), "create", "leave_request", row.id, f"Employee {data.employee_id}")
    db.commit()
    return row


@router.post("/leave-requests/{leave_id}/status", response_model=LeaveRequestResponse)
def update_leave_status(
    leave_id: int,
    data: LeaveRequestUpdate,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("Admin", "Manager")),
):
    row = db.query(LeaveRequest).filter(LeaveRequest.id == leave_id).first()
    if not row:
        raise HTTPException(status_code=404, detail="Leave request not found")
    row.status = data.status
    db.commit()
    db.refresh(row)
    log_action(db, getattr(current_user, "username", None), "update_status", "leave_request", row.id, data.status)
    db.commit()
    return row


@router.get("/leave-requests", response_model=list[LeaveRequestResponse])
def get_leave_requests(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    return db.query(LeaveRequest).order_by(LeaveRequest.id.desc()).all()


@router.post("/tasks", response_model=TaskItemResponse)
def create_task(
    data: TaskItemCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    if data.assigned_employee_id:
        employee = db.query(Employee).filter(Employee.id == data.assigned_employee_id).first()
        if not employee:
            raise HTTPException(status_code=404, detail="Assigned employee not found")

    row = TaskItem(**data.model_dump())
    db.add(row)
    db.commit()
    db.refresh(row)
    log_action(db, getattr(current_user, "username", None), "create", "task", row.id, row.title)
    db.commit()
    return row


@router.post("/tasks/{task_id}", response_model=TaskItemResponse)
def update_task(
    task_id: int,
    data: TaskItemUpdate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    row = db.query(TaskItem).filter(TaskItem.id == task_id).first()
    if not row:
        raise HTTPException(status_code=404, detail="Task not found")

    for key, value in data.model_dump(exclude_unset=True).items():
        setattr(row, key, value)

    db.commit()
    db.refresh(row)
    log_action(db, getattr(current_user, "username", None), "update", "task", row.id, row.status)
    db.commit()
    return row


@router.get("/tasks", response_model=list[TaskItemResponse])
def get_tasks(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    return db.query(TaskItem).order_by(TaskItem.id.desc()).all()
