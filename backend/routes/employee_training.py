from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from backend.audit import log_action
from backend.database import get_db
from backend.dependencies import get_current_user
from backend.models import EmployeeMaster, EmployeeTraining
from backend.schemas import EmployeeTrainingCreate, EmployeeTrainingUpdate

router = APIRouter(prefix="/employee-training", tags=["Employee Training"])


@router.get("/")
def list_training(
    employee_id: int | None = None,
    status: str | None = None,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    q = db.query(EmployeeTraining)
    if employee_id is not None:
        q = q.filter(EmployeeTraining.employee_id == employee_id)
    if status:
        q = q.filter(EmployeeTraining.status == status)
    rows = q.order_by(EmployeeTraining.id.desc()).all()
    return [
        {
            "id": r.id,
            "employee_id": r.employee_id,
            "training_title": r.training_title,
            "provider": r.provider,
            "training_type": r.training_type,
            "start_date": r.start_date.isoformat() if r.start_date else None,
            "end_date": r.end_date.isoformat() if r.end_date else None,
            "status": r.status,
            "score": float(r.score or 0),
            "certificate_path": r.certificate_path,
            "notes": r.notes,
            "created_at": r.created_at.isoformat() if r.created_at else None,
        }
        for r in rows
    ]


@router.post("/")
def create_training(
    data: EmployeeTrainingCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    if not db.query(EmployeeMaster).filter(EmployeeMaster.id == data.employee_id).first():
        raise HTTPException(status_code=404, detail="Employee not found")
    row = EmployeeTraining(**data.model_dump())
    db.add(row)
    db.commit()
    db.refresh(row)
    log_action(db, getattr(current_user, "username", None), "create", "employee_training", row.id, row.training_title)
    db.commit()
    return {"message": "Training record created", "id": row.id}


@router.post("/{training_id}/update")
def update_training(
    training_id: int,
    data: EmployeeTrainingUpdate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    row = db.query(EmployeeTraining).filter(EmployeeTraining.id == training_id).first()
    if not row:
        raise HTTPException(status_code=404, detail="Training record not found")
    payload = data.model_dump(exclude_unset=True)
    for key, value in payload.items():
        setattr(row, key, value)
    db.commit()
    log_action(db, getattr(current_user, "username", None), "update", "employee_training", row.id, row.training_title)
    db.commit()
    return {"message": "Training record updated", "id": row.id}


@router.get("/summary")
def training_summary(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    rows = db.query(EmployeeTraining).all()
    return {
        "training_count": len(rows),
        "planned_count": sum(1 for r in rows if r.status == "planned"),
        "in_progress_count": sum(1 for r in rows if r.status == "in_progress"),
        "completed_count": sum(1 for r in rows if r.status == "completed"),
        "cancelled_count": sum(1 for r in rows if r.status == "cancelled"),
        "average_score": round(sum(float(r.score or 0) for r in rows) / len(rows), 2) if rows else 0,
    }
