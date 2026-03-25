from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from backend.database import get_db
from backend.dependencies import get_current_user
from backend.models import ApprovalRequest, ApprovalWorkflowRule
from backend.schemas import ApprovalWorkflowPreviewRequest, ApprovalWorkflowRuleCreate

router = APIRouter(prefix="/approval-workflows", tags=["Approval Workflows"])


def _select_rule(db: Session, workflow_type: str, amount: float):
    rows = (
        db.query(ApprovalWorkflowRule)
        .filter(
            ApprovalWorkflowRule.workflow_type == workflow_type,
            ApprovalWorkflowRule.is_active == True,
            ApprovalWorkflowRule.min_amount <= amount,
        )
        .order_by(ApprovalWorkflowRule.required_levels.desc(), ApprovalWorkflowRule.min_amount.desc())
        .all()
    )
    for row in rows:
        if row.max_amount is None or amount <= float(row.max_amount):
            return row
    return None


@router.get("/rules")
def list_rules(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    rows = db.query(ApprovalWorkflowRule).order_by(ApprovalWorkflowRule.workflow_type.asc(), ApprovalWorkflowRule.id.desc()).all()
    return [
        {
            "id": r.id,
            "workflow_type": r.workflow_type,
            "name": r.name,
            "min_amount": float(r.min_amount or 0),
            "max_amount": float(r.max_amount) if r.max_amount is not None else None,
            "required_levels": r.required_levels,
            "allowed_role": r.allowed_role,
            "is_active": r.is_active,
            "notes": r.notes,
            "created_at": r.created_at.isoformat() if r.created_at else None,
        }
        for r in rows
    ]


@router.post("/rules")
def create_rule(
    data: ApprovalWorkflowRuleCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    if data.required_levels < 1:
        raise HTTPException(status_code=400, detail="required_levels must be at least 1")
    row = ApprovalWorkflowRule(**data.model_dump())
    db.add(row)
    db.commit()
    db.refresh(row)
    return {"message": "Approval workflow rule created", "id": row.id}


@router.post("/preview")
def preview_rule(
    data: ApprovalWorkflowPreviewRequest,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    row = _select_rule(db, data.workflow_type, float(data.amount or 0))
    if not row:
        return {
            "matched": False,
            "workflow_type": data.workflow_type,
            "amount": float(data.amount or 0),
            "required_levels": 1,
            "allowed_role": None,
            "message": "No specific workflow matched; default single approval applies",
        }
    return {
        "matched": True,
        "rule_id": row.id,
        "workflow_type": row.workflow_type,
        "name": row.name,
        "amount": float(data.amount or 0),
        "required_levels": row.required_levels,
        "allowed_role": row.allowed_role,
        "message": "Workflow matched",
    }


@router.post("/create-request")
def create_request_from_workflow(
    payload: dict,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    workflow_type = payload.get("workflow_type")
    amount = float(payload.get("amount", 0) or 0)
    title = payload.get("title")
    notes = payload.get("notes")
    reference_type = payload.get("reference_type")
    reference_id = payload.get("reference_id")

    if not workflow_type:
        raise HTTPException(status_code=400, detail="workflow_type is required")

    row = _select_rule(db, workflow_type, amount)
    levels = row.required_levels if row else 1

    req = ApprovalRequest(
        approval_type=workflow_type,
        reference_type=reference_type,
        reference_id=reference_id,
        requested_by_user_id=getattr(current_user, "id", None),
        approved_by_user_id=None,
        status="pending",
        level_required=levels,
        current_level=1,
        title=title or f"{workflow_type.title()} approval",
        notes=notes or (row.notes if row else None),
    )
    db.add(req)
    db.commit()
    db.refresh(req)
    return {
        "message": "Approval request created from workflow",
        "approval_request_id": req.id,
        "required_levels": req.level_required,
        "matched_rule_id": row.id if row else None,
    }
