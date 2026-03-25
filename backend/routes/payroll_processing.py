from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from backend.audit import log_action
from backend.database import get_db
from backend.dependencies import get_current_user
from backend.models import Branch, Company, PayrollRun, PayrollSlip
from backend.schemas import PayrollRunCreate

router = APIRouter(prefix="/payroll-processing", tags=["Payroll Processing"])


@router.get("/runs")
def list_payroll_runs(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    rows = db.query(PayrollRun).order_by(PayrollRun.id.desc()).all()
    slips = db.query(PayrollSlip).all()
    by_run = {}
    for slip in slips:
        by_run.setdefault(slip.payroll_run_id, []).append(slip)
    return [
        {
            "id": r.id,
            "period_label": r.period_label,
            "company_id": r.company_id,
            "branch_id": r.branch_id,
            "status": r.status,
            "notes": r.notes,
            "created_at": r.created_at.isoformat() if r.created_at else None,
            "slips": [
                {
                    "id": s.id,
                    "employee_name": s.employee_name,
                    "basic_salary": float(s.basic_salary or 0),
                    "allowances": float(s.allowances or 0),
                    "deductions": float(s.deductions or 0),
                    "net_salary": float(s.net_salary or 0),
                    "status": s.status,
                }
                for s in by_run.get(r.id, [])
            ],
        }
        for r in rows
    ]


@router.post("/runs")
def create_payroll_run(
    data: PayrollRunCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    if data.company_id and not db.query(Company).filter(Company.id == data.company_id).first():
        raise HTTPException(status_code=404, detail="Company not found")
    if data.branch_id and not db.query(Branch).filter(Branch.id == data.branch_id).first():
        raise HTTPException(status_code=404, detail="Branch not found")
    if not data.slips:
        raise HTTPException(status_code=400, detail="At least one payroll slip is required")

    row = PayrollRun(
        period_label=data.period_label,
        company_id=data.company_id,
        branch_id=data.branch_id,
        status="draft",
        notes=data.notes,
    )
    db.add(row)
    db.flush()

    for slip in data.slips:
        net = float(slip.basic_salary or 0) + float(slip.allowances or 0) - float(slip.deductions or 0)
        db.add(PayrollSlip(
            payroll_run_id=row.id,
            employee_name=slip.employee_name,
            basic_salary=float(slip.basic_salary or 0),
            allowances=float(slip.allowances or 0),
            deductions=float(slip.deductions or 0),
            net_salary=net,
            status="draft",
        ))

    db.commit()
    db.refresh(row)
    log_action(db, getattr(current_user, "username", None), "create", "payroll_run", row.id, row.period_label)
    db.commit()
    return {"message": "Payroll run created", "id": row.id}


@router.get("/slips")
def list_payroll_slips(
    payroll_run_id: int | None = None,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    q = db.query(PayrollSlip)
    if payroll_run_id is not None:
        q = q.filter(PayrollSlip.payroll_run_id == payroll_run_id)
    rows = q.order_by(PayrollSlip.id.desc()).all()
    return [
        {
            "id": r.id,
            "payroll_run_id": r.payroll_run_id,
            "employee_name": r.employee_name,
            "basic_salary": float(r.basic_salary or 0),
            "allowances": float(r.allowances or 0),
            "deductions": float(r.deductions or 0),
            "net_salary": float(r.net_salary or 0),
            "status": r.status,
            "created_at": r.created_at.isoformat() if r.created_at else None,
        }
        for r in rows
    ]


@router.post("/runs/{run_id}/process")
def process_payroll_run(
    run_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    row = db.query(PayrollRun).filter(PayrollRun.id == run_id).first()
    if not row:
        raise HTTPException(status_code=404, detail="Payroll run not found")
    row.status = "processed"
    slips = db.query(PayrollSlip).filter(PayrollSlip.payroll_run_id == row.id).all()
    for slip in slips:
        slip.status = "approved"
    db.commit()
    log_action(db, getattr(current_user, "username", None), "process", "payroll_run", row.id, row.period_label)
    db.commit()
    return {"message": "Payroll processed", "id": row.id}


@router.post("/runs/{run_id}/mark-paid")
def mark_payroll_paid(
    run_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    row = db.query(PayrollRun).filter(PayrollRun.id == run_id).first()
    if not row:
        raise HTTPException(status_code=404, detail="Payroll run not found")
    row.status = "paid"
    slips = db.query(PayrollSlip).filter(PayrollSlip.payroll_run_id == row.id).all()
    for slip in slips:
        slip.status = "paid"
    db.commit()
    log_action(db, getattr(current_user, "username", None), "pay", "payroll_run", row.id, row.period_label)
    db.commit()
    return {"message": "Payroll marked paid", "id": row.id}


@router.get("/summary")
def payroll_summary(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    runs = db.query(PayrollRun).all()
    slips = db.query(PayrollSlip).all()
    return {
        "runs_count": len(runs),
        "draft_runs": sum(1 for r in runs if r.status == "draft"),
        "processed_runs": sum(1 for r in runs if r.status == "processed"),
        "paid_runs": sum(1 for r in runs if r.status == "paid"),
        "total_net_salary": sum(float(s.net_salary or 0) for s in slips),
        "total_deductions": sum(float(s.deductions or 0) for s in slips),
    }
