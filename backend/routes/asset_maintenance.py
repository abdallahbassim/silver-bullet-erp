from datetime import datetime, timedelta
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from backend.audit import log_action
from backend.database import get_db
from backend.dependencies import get_current_user
from backend.models import AssetMaintenanceLog, AssetMaintenancePlan, Branch, Company, FixedAsset
from backend.schemas import AssetMaintenanceLogCreate, AssetMaintenancePlanCreate

router = APIRouter(prefix="/asset-maintenance", tags=["Asset Maintenance"])


@router.get("/plans")
def list_plans(
    status: str | None = None,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    q = db.query(AssetMaintenancePlan)
    if status:
        q = q.filter(AssetMaintenancePlan.status == status)
    rows = q.order_by(AssetMaintenancePlan.id.desc()).all()
    return [
        {
            "id": r.id,
            "asset_name": r.asset_name,
            "fixed_asset_id": r.fixed_asset_id,
            "company_id": r.company_id,
            "branch_id": r.branch_id,
            "maintenance_type": r.maintenance_type,
            "frequency_days": int(r.frequency_days or 0),
            "next_due_date": r.next_due_date.isoformat() if r.next_due_date else None,
            "assigned_to": r.assigned_to,
            "status": r.status,
            "notes": r.notes,
            "created_at": r.created_at.isoformat() if r.created_at else None,
        }
        for r in rows
    ]


@router.post("/plans")
def create_plan(
    data: AssetMaintenancePlanCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    if data.fixed_asset_id and not db.query(FixedAsset).filter(FixedAsset.id == data.fixed_asset_id).first():
        raise HTTPException(status_code=404, detail="Fixed asset not found")
    if data.company_id and not db.query(Company).filter(Company.id == data.company_id).first():
        raise HTTPException(status_code=404, detail="Company not found")
    if data.branch_id and not db.query(Branch).filter(Branch.id == data.branch_id).first():
        raise HTTPException(status_code=404, detail="Branch not found")
    if int(data.frequency_days or 0) <= 0:
        raise HTTPException(status_code=400, detail="frequency_days must be greater than 0")

    next_due = data.next_due_date or (datetime.utcnow() + timedelta(days=int(data.frequency_days)))
    row = AssetMaintenancePlan(
        asset_name=data.asset_name,
        fixed_asset_id=data.fixed_asset_id,
        company_id=data.company_id,
        branch_id=data.branch_id,
        maintenance_type=data.maintenance_type,
        frequency_days=int(data.frequency_days),
        next_due_date=next_due,
        assigned_to=data.assigned_to,
        status="active",
        notes=data.notes,
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    log_action(db, getattr(current_user, "username", None), "create", "asset_maintenance_plan", row.id, row.asset_name)
    db.commit()
    return {"message": "Maintenance plan created", "id": row.id}


@router.get("/logs")
def list_logs(
    maintenance_plan_id: int | None = None,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    q = db.query(AssetMaintenanceLog)
    if maintenance_plan_id is not None:
        q = q.filter(AssetMaintenanceLog.maintenance_plan_id == maintenance_plan_id)
    rows = q.order_by(AssetMaintenanceLog.id.desc()).all()
    return [
        {
            "id": r.id,
            "maintenance_plan_id": r.maintenance_plan_id,
            "performed_date": r.performed_date.isoformat() if r.performed_date else None,
            "technician_name": r.technician_name,
            "cost": float(r.cost or 0),
            "result_status": r.result_status,
            "notes": r.notes,
            "next_due_date": r.next_due_date.isoformat() if r.next_due_date else None,
            "created_at": r.created_at.isoformat() if r.created_at else None,
        }
        for r in rows
    ]


@router.post("/logs")
def create_log(
    data: AssetMaintenanceLogCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    plan = db.query(AssetMaintenancePlan).filter(AssetMaintenancePlan.id == data.maintenance_plan_id).first()
    if not plan:
        raise HTTPException(status_code=404, detail="Maintenance plan not found")

    next_due = data.next_due_date or (data.performed_date + timedelta(days=int(plan.frequency_days or 30)))
    row = AssetMaintenanceLog(
        maintenance_plan_id=data.maintenance_plan_id,
        performed_date=data.performed_date,
        technician_name=data.technician_name,
        cost=float(data.cost or 0),
        result_status=data.result_status,
        notes=data.notes,
        next_due_date=next_due,
    )
    db.add(row)
    plan.next_due_date = next_due
    db.commit()
    db.refresh(row)
    log_action(db, getattr(current_user, "username", None), "create", "asset_maintenance_log", row.id, row.result_status)
    db.commit()
    return {"message": "Maintenance log created", "id": row.id}


@router.get("/summary")
def maintenance_summary(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    plans = db.query(AssetMaintenancePlan).all()
    logs = db.query(AssetMaintenanceLog).all()
    now = datetime.utcnow()
    return {
        "plans_count": len(plans),
        "active_plans": sum(1 for p in plans if p.status == "active"),
        "overdue_plans": sum(1 for p in plans if p.next_due_date and p.next_due_date < now and p.status == "active"),
        "completed_logs": sum(1 for l in logs if l.result_status == "done"),
        "issue_found_logs": sum(1 for l in logs if l.result_status == "issue_found"),
        "total_cost": sum(float(l.cost or 0) for l in logs),
    }
