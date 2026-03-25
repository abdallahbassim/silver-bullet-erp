from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from backend.audit import log_action
from backend.database import get_db
from backend.dependencies import get_current_user
from backend.models import Branch, Company, EmployeeAttendance, EmployeeMaster
from backend.schemas import EmployeeAttendanceCreate, EmployeeMasterCreate

router = APIRouter(prefix="/employee-attendance", tags=["Employee Attendance"])


@router.get("/employees")
def list_employees(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    rows = db.query(EmployeeMaster).order_by(EmployeeMaster.id.desc()).all()
    return [
        {
            "id": r.id,
            "employee_code": r.employee_code,
            "full_name": r.full_name,
            "company_id": r.company_id,
            "branch_id": r.branch_id,
            "department": r.department,
            "job_title": r.job_title,
            "mobile": r.mobile,
            "email": r.email,
            "hire_date": r.hire_date.isoformat() if r.hire_date else None,
            "basic_salary": float(r.basic_salary or 0),
            "status": r.status,
            "notes": r.notes,
            "created_at": r.created_at.isoformat() if r.created_at else None,
        }
        for r in rows
    ]


@router.post("/employees")
def create_employee(
    data: EmployeeMasterCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    if db.query(EmployeeMaster).filter(EmployeeMaster.employee_code == data.employee_code).first():
        raise HTTPException(status_code=400, detail="employee_code already exists")
    if data.company_id and not db.query(Company).filter(Company.id == data.company_id).first():
        raise HTTPException(status_code=404, detail="Company not found")
    if data.branch_id and not db.query(Branch).filter(Branch.id == data.branch_id).first():
        raise HTTPException(status_code=404, detail="Branch not found")

    row = EmployeeMaster(**data.model_dump(), status="active")
    db.add(row)
    db.commit()
    db.refresh(row)
    log_action(db, getattr(current_user, "username", None), "create", "employee_master", row.id, row.employee_code)
    db.commit()
    return {"message": "Employee created", "id": row.id}


@router.get("/attendance")
def list_attendance(
    employee_id: int | None = None,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    q = db.query(EmployeeAttendance)
    if employee_id is not None:
        q = q.filter(EmployeeAttendance.employee_id == employee_id)
    rows = q.order_by(EmployeeAttendance.id.desc()).all()
    return [
        {
            "id": r.id,
            "employee_id": r.employee_id,
            "attendance_date": r.attendance_date.isoformat() if r.attendance_date else None,
            "check_in": r.check_in,
            "check_out": r.check_out,
            "status": r.status,
            "notes": r.notes,
            "created_at": r.created_at.isoformat() if r.created_at else None,
        }
        for r in rows
    ]


@router.post("/attendance")
def create_attendance(
    data: EmployeeAttendanceCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    if not db.query(EmployeeMaster).filter(EmployeeMaster.id == data.employee_id).first():
        raise HTTPException(status_code=404, detail="Employee not found")

    row = EmployeeAttendance(**data.model_dump())
    db.add(row)
    db.commit()
    db.refresh(row)
    log_action(db, getattr(current_user, "username", None), "create", "employee_attendance", row.id, row.status)
    db.commit()
    return {"message": "Attendance saved", "id": row.id}


@router.get("/summary")
def attendance_summary(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    employees = db.query(EmployeeMaster).all()
    attendance = db.query(EmployeeAttendance).all()
    return {
        "employees_count": len(employees),
        "active_employees": sum(1 for e in employees if e.status == "active"),
        "attendance_count": len(attendance),
        "present_count": sum(1 for a in attendance if a.status == "present"),
        "absent_count": sum(1 for a in attendance if a.status == "absent"),
        "leave_count": sum(1 for a in attendance if a.status == "leave"),
        "late_count": sum(1 for a in attendance if a.status == "late"),
    }
