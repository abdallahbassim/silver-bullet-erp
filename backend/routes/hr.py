from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from backend.database import get_db
from backend.dependencies import get_current_user
from backend.models import Employee, Payroll
from backend.schemas import EmployeeCreate, EmployeeResponse, PayrollCreate, PayrollResponse

router = APIRouter(tags=["HR"])


@router.post("/employees", response_model=EmployeeResponse)
def create_employee(
    data: EmployeeCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    employee = Employee(**data.model_dump(), is_active=True)
    db.add(employee)
    db.commit()
    db.refresh(employee)
    return employee


@router.get("/employees", response_model=list[EmployeeResponse])
def get_employees(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    return db.query(Employee).order_by(Employee.id.asc()).all()


@router.post("/payroll", response_model=PayrollResponse)
def create_payroll(
    data: PayrollCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    employee = db.query(Employee).filter(Employee.id == data.employee_id).first()
    if not employee:
        raise HTTPException(status_code=404, detail="Employee not found")

    net_salary = employee.base_salary + data.bonus - data.deduction

    payroll = Payroll(
        employee_id=data.employee_id,
        payroll_month=data.payroll_month,
        base_salary=employee.base_salary,
        bonus=data.bonus,
        deduction=data.deduction,
        net_salary=net_salary,
    )
    db.add(payroll)
    db.commit()
    db.refresh(payroll)
    return payroll


@router.get("/payroll", response_model=list[PayrollResponse])
def get_payroll(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    return db.query(Payroll).order_by(Payroll.id.desc()).all()
