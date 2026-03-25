from datetime import datetime, timedelta
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from backend.audit import log_action
from backend.database import get_db
from backend.dependencies import get_current_user
from backend.models import ContractRecord, Customer, EmployeeMaster, Supplier
from backend.schemas import ContractRecordCreate, ContractRecordUpdate

router = APIRouter(prefix="/contracts-management", tags=["Contracts Management"])


def _effective_status(row: ContractRecord):
    if row.end_date and row.end_date < datetime.utcnow() and row.status == "active":
        return "expired"
    return row.status


@router.get("/")
def list_contracts(
    contract_type: str | None = None,
    status: str | None = None,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    q = db.query(ContractRecord)
    if contract_type:
        q = q.filter(ContractRecord.contract_type == contract_type)
    if status:
        q = q.filter(ContractRecord.status == status)
    rows = q.order_by(ContractRecord.id.desc()).all()
    return [
        {
            "id": r.id,
            "contract_type": r.contract_type,
            "related_id": r.related_id,
            "contract_number": r.contract_number,
            "title": r.title,
            "start_date": r.start_date.isoformat() if r.start_date else None,
            "end_date": r.end_date.isoformat() if r.end_date else None,
            "value_amount": float(r.value_amount or 0),
            "status": _effective_status(r),
            "renewal_reminder_days": int(r.renewal_reminder_days or 0),
            "file_path": r.file_path,
            "notes": r.notes,
            "created_at": r.created_at.isoformat() if r.created_at else None,
        }
        for r in rows
    ]


@router.post("/")
def create_contract(
    data: ContractRecordCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    if db.query(ContractRecord).filter(ContractRecord.contract_number == data.contract_number).first():
        raise HTTPException(status_code=400, detail="contract_number already exists")

    if data.contract_type == "customer" and data.related_id and not db.query(Customer).filter(Customer.id == data.related_id).first():
        raise HTTPException(status_code=404, detail="Customer not found")
    if data.contract_type == "supplier" and data.related_id and not db.query(Supplier).filter(Supplier.id == data.related_id).first():
        raise HTTPException(status_code=404, detail="Supplier not found")
    if data.contract_type == "employee" and data.related_id and not db.query(EmployeeMaster).filter(EmployeeMaster.id == data.related_id).first():
        raise HTTPException(status_code=404, detail="Employee not found")

    row = ContractRecord(
        **data.model_dump(),
        status="draft",
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    log_action(db, getattr(current_user, "username", None), "create", "contract_record", row.id, row.contract_number)
    db.commit()
    return {"message": "Contract created", "id": row.id}


@router.post("/{contract_id}/update")
def update_contract(
    contract_id: int,
    data: ContractRecordUpdate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    row = db.query(ContractRecord).filter(ContractRecord.id == contract_id).first()
    if not row:
        raise HTTPException(status_code=404, detail="Contract not found")
    payload = data.model_dump(exclude_unset=True)
    for key, value in payload.items():
        setattr(row, key, value)
    db.commit()
    log_action(db, getattr(current_user, "username", None), "update", "contract_record", row.id, row.contract_number)
    db.commit()
    return {"message": "Contract updated", "id": row.id}


@router.get("/renewals")
def contract_renewals(
    within_days: int = 30,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    now = datetime.utcnow()
    limit = now + timedelta(days=int(within_days or 30))
    rows = db.query(ContractRecord).all()
    result = []
    for r in rows:
        if r.end_date and now <= r.end_date <= limit and _effective_status(r) in {"active", "draft"}:
            result.append({
                "id": r.id,
                "contract_number": r.contract_number,
                "title": r.title,
                "contract_type": r.contract_type,
                "end_date": r.end_date.isoformat() if r.end_date else None,
                "status": _effective_status(r),
                "renewal_reminder_days": int(r.renewal_reminder_days or 0),
            })
    return result


@router.get("/summary")
def contract_summary(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    rows = db.query(ContractRecord).all()
    now = datetime.utcnow()
    return {
        "contracts_count": len(rows),
        "draft_count": sum(1 for r in rows if r.status == "draft"),
        "active_count": sum(1 for r in rows if _effective_status(r) == "active"),
        "expired_count": sum(1 for r in rows if _effective_status(r) == "expired"),
        "terminated_count": sum(1 for r in rows if r.status == "terminated"),
        "renewal_due_count": sum(1 for r in rows if r.end_date and now <= r.end_date <= now + timedelta(days=int(r.renewal_reminder_days or 30))),
        "total_value": sum(float(r.value_amount or 0) for r in rows),
    }
