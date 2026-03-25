from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from backend.audit import log_action
from backend.database import get_db
from backend.dependencies import get_current_user
from backend.models import EmployeeEvaluation, EmployeeMaster
from backend.schemas import EmployeeEvaluationCreate, EmployeeEvaluationUpdate

router = APIRouter(prefix="/employee-evaluations", tags=["Employee Evaluations"])


def _calc_total(data_dict: dict):
    values = [
        float(data_dict.get("punctuality_score", 0) or 0),
        float(data_dict.get("productivity_score", 0) or 0),
        float(data_dict.get("teamwork_score", 0) or 0),
        float(data_dict.get("behavior_score", 0) or 0),
    ]
    return round(sum(values) / len(values), 2)


@router.get("/")
def list_evaluations(
    employee_id: int | None = None,
    review_period: str | None = None,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    q = db.query(EmployeeEvaluation)
    if employee_id is not None:
        q = q.filter(EmployeeEvaluation.employee_id == employee_id)
    if review_period:
        q = q.filter(EmployeeEvaluation.review_period == review_period)
    rows = q.order_by(EmployeeEvaluation.id.desc()).all()
    return [
        {
            "id": r.id,
            "employee_id": r.employee_id,
            "reviewer_name": r.reviewer_name,
            "review_period": r.review_period,
            "punctuality_score": float(r.punctuality_score or 0),
            "productivity_score": float(r.productivity_score or 0),
            "teamwork_score": float(r.teamwork_score or 0),
            "behavior_score": float(r.behavior_score or 0),
            "total_score": float(r.total_score or 0),
            "recommendation": r.recommendation,
            "notes": r.notes,
            "status": r.status,
            "created_at": r.created_at.isoformat() if r.created_at else None,
        }
        for r in rows
    ]


@router.post("/")
def create_evaluation(
    data: EmployeeEvaluationCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    employee = db.query(EmployeeMaster).filter(EmployeeMaster.id == data.employee_id).first()
    if not employee:
        raise HTTPException(status_code=404, detail="Employee not found")

    payload = data.model_dump()
    payload["total_score"] = _calc_total(payload)
    payload["status"] = "draft"

    row = EmployeeEvaluation(**payload)
    db.add(row)
    db.commit()
    db.refresh(row)
    log_action(db, getattr(current_user, "username", None), "create", "employee_evaluation", row.id, row.review_period)
    db.commit()
    return {"message": "Employee evaluation created", "id": row.id}


@router.post("/{evaluation_id}/update")
def update_evaluation(
    evaluation_id: int,
    data: EmployeeEvaluationUpdate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    row = db.query(EmployeeEvaluation).filter(EmployeeEvaluation.id == evaluation_id).first()
    if not row:
        raise HTTPException(status_code=404, detail="Employee evaluation not found")

    payload = data.model_dump(exclude_unset=True)
    for key, value in payload.items():
        setattr(row, key, value)

    score_fields = {"punctuality_score", "productivity_score", "teamwork_score", "behavior_score"}
    if any(k in payload for k in score_fields):
        row.total_score = _calc_total({
            "punctuality_score": row.punctuality_score,
            "productivity_score": row.productivity_score,
            "teamwork_score": row.teamwork_score,
            "behavior_score": row.behavior_score,
        })

    db.commit()
    log_action(db, getattr(current_user, "username", None), "update", "employee_evaluation", row.id, row.review_period)
    db.commit()
    return {"message": "Employee evaluation updated", "id": row.id}


@router.post("/{evaluation_id}/submit")
def submit_evaluation(
    evaluation_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    row = db.query(EmployeeEvaluation).filter(EmployeeEvaluation.id == evaluation_id).first()
    if not row:
        raise HTTPException(status_code=404, detail="Employee evaluation not found")
    row.status = "submitted"
    db.commit()
    log_action(db, getattr(current_user, "username", None), "submit", "employee_evaluation", row.id, row.review_period)
    db.commit()
    return {"message": "Employee evaluation submitted", "id": row.id}


@router.post("/{evaluation_id}/approve")
def approve_evaluation(
    evaluation_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    row = db.query(EmployeeEvaluation).filter(EmployeeEvaluation.id == evaluation_id).first()
    if not row:
        raise HTTPException(status_code=404, detail="Employee evaluation not found")
    row.status = "approved"
    db.commit()
    log_action(db, getattr(current_user, "username", None), "approve", "employee_evaluation", row.id, row.review_period)
    db.commit()
    return {"message": "Employee evaluation approved", "id": row.id}


@router.get("/summary")
def evaluation_summary(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    rows = db.query(EmployeeEvaluation).all()
    return {
        "evaluations_count": len(rows),
        "draft_count": sum(1 for r in rows if r.status == "draft"),
        "submitted_count": sum(1 for r in rows if r.status == "submitted"),
        "approved_count": sum(1 for r in rows if r.status == "approved"),
        "average_score": round(sum(float(r.total_score or 0) for r in rows) / len(rows), 2) if rows else 0,
        "top_score": max((float(r.total_score or 0) for r in rows), default=0),
    }
