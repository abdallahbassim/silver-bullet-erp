from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from backend.audit import log_action
from backend.database import get_db
from backend.dependencies import get_current_user
from backend.models import Branch, Company, CostCenter, CostCenterEntry
from backend.schemas import CostCenterCreate, CostCenterEntryCreate, CostCenterUpdate

router = APIRouter(prefix="/cost-centers", tags=["Cost Centers"])


@router.get("/")
def list_cost_centers(
    status: str | None = None,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    q = db.query(CostCenter)
    if status:
        q = q.filter(CostCenter.status == status)
    rows = q.order_by(CostCenter.id.desc()).all()
    return [
        {
            "id": r.id,
            "code": r.code,
            "name": r.name,
            "company_id": r.company_id,
            "branch_id": r.branch_id,
            "manager_name": r.manager_name,
            "status": r.status,
            "notes": r.notes,
            "created_at": r.created_at.isoformat() if r.created_at else None,
        }
        for r in rows
    ]


@router.post("/")
def create_cost_center(
    data: CostCenterCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    if db.query(CostCenter).filter(CostCenter.code == data.code).first():
        raise HTTPException(status_code=400, detail="code already exists")
    if data.company_id and not db.query(Company).filter(Company.id == data.company_id).first():
        raise HTTPException(status_code=404, detail="Company not found")
    if data.branch_id and not db.query(Branch).filter(Branch.id == data.branch_id).first():
        raise HTTPException(status_code=404, detail="Branch not found")

    row = CostCenter(
        code=data.code,
        name=data.name,
        company_id=data.company_id,
        branch_id=data.branch_id,
        manager_name=data.manager_name,
        status="active",
        notes=data.notes,
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    log_action(db, getattr(current_user, "username", None), "create", "cost_center", row.id, row.code)
    db.commit()
    return {"message": "Cost center created", "id": row.id}


@router.post("/{cost_center_id}/update")
def update_cost_center(
    cost_center_id: int,
    data: CostCenterUpdate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    row = db.query(CostCenter).filter(CostCenter.id == cost_center_id).first()
    if not row:
        raise HTTPException(status_code=404, detail="Cost center not found")
    payload = data.model_dump(exclude_unset=True)
    for key, value in payload.items():
        setattr(row, key, value)
    db.commit()
    log_action(db, getattr(current_user, "username", None), "update", "cost_center", row.id, row.code)
    db.commit()
    return {"message": "Cost center updated", "id": row.id}


@router.get("/entries")
def list_cost_center_entries(
    cost_center_id: int | None = None,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    q = db.query(CostCenterEntry)
    if cost_center_id is not None:
        q = q.filter(CostCenterEntry.cost_center_id == cost_center_id)
    rows = q.order_by(CostCenterEntry.id.desc()).all()
    return [
        {
            "id": r.id,
            "cost_center_id": r.cost_center_id,
            "entry_date": r.entry_date.isoformat() if r.entry_date else None,
            "entry_type": r.entry_type,
            "amount": float(r.amount or 0),
            "reference_type": r.reference_type,
            "reference_id": r.reference_id,
            "description": r.description,
            "created_at": r.created_at.isoformat() if r.created_at else None,
        }
        for r in rows
    ]


@router.post("/entries")
def create_cost_center_entry(
    data: CostCenterEntryCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    if not db.query(CostCenter).filter(CostCenter.id == data.cost_center_id).first():
        raise HTTPException(status_code=404, detail="Cost center not found")
    if float(data.amount or 0) <= 0:
        raise HTTPException(status_code=400, detail="amount must be greater than 0")

    row = CostCenterEntry(**data.model_dump())
    db.add(row)
    db.commit()
    db.refresh(row)
    log_action(db, getattr(current_user, "username", None), "create", "cost_center_entry", row.id, row.entry_type)
    db.commit()
    return {"message": "Cost center entry created", "id": row.id}


@router.get("/summary")
def cost_center_summary(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    centers = db.query(CostCenter).all()
    entries = db.query(CostCenterEntry).all()
    expense_total = sum(float(e.amount or 0) for e in entries if e.entry_type == "expense")
    revenue_total = sum(float(e.amount or 0) for e in entries if e.entry_type == "revenue")
    allocation_total = sum(float(e.amount or 0) for e in entries if e.entry_type == "allocation")
    return {
        "cost_centers_count": len(centers),
        "active_count": sum(1 for c in centers if c.status == "active"),
        "expense_total": expense_total,
        "revenue_total": revenue_total,
        "allocation_total": allocation_total,
        "net_total": revenue_total - expense_total,
    }
