from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from backend.audit import log_action
from backend.database import get_db
from backend.dependencies import get_current_user
from backend.models import Branch, Company, CrmOpportunity, Customer
from backend.schemas import CrmOpportunityCreate, CrmOpportunityUpdate

router = APIRouter(prefix="/crm-opportunities", tags=["CRM Opportunities"])


@router.get("/")
def list_opportunities(
    stage: str | None = None,
    customer_id: int | None = None,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    q = db.query(CrmOpportunity)
    if stage:
        q = q.filter(CrmOpportunity.stage == stage)
    if customer_id is not None:
        q = q.filter(CrmOpportunity.customer_id == customer_id)
    rows = q.order_by(CrmOpportunity.id.desc()).all()
    return [
        {
            "id": r.id,
            "opportunity_code": r.opportunity_code,
            "title": r.title,
            "customer_id": r.customer_id,
            "company_id": r.company_id,
            "branch_id": r.branch_id,
            "stage": r.stage,
            "expected_value": float(r.expected_value or 0),
            "probability_percent": float(r.probability_percent or 0),
            "weighted_value": round(float(r.expected_value or 0) * (float(r.probability_percent or 0) / 100.0), 2),
            "expected_close_date": r.expected_close_date.isoformat() if r.expected_close_date else None,
            "owner_name": r.owner_name,
            "source": r.source,
            "notes": r.notes,
            "created_at": r.created_at.isoformat() if r.created_at else None,
        }
        for r in rows
    ]


@router.post("/")
def create_opportunity(
    data: CrmOpportunityCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    if db.query(CrmOpportunity).filter(CrmOpportunity.opportunity_code == data.opportunity_code).first():
        raise HTTPException(status_code=400, detail="opportunity_code already exists")
    if data.customer_id and not db.query(Customer).filter(Customer.id == data.customer_id).first():
        raise HTTPException(status_code=404, detail="Customer not found")
    if data.company_id and not db.query(Company).filter(Company.id == data.company_id).first():
        raise HTTPException(status_code=404, detail="Company not found")
    if data.branch_id and not db.query(Branch).filter(Branch.id == data.branch_id).first():
        raise HTTPException(status_code=404, detail="Branch not found")

    row = CrmOpportunity(**data.model_dump())
    db.add(row)
    db.commit()
    db.refresh(row)
    log_action(db, getattr(current_user, "username", None), "create", "crm_opportunity", row.id, row.opportunity_code)
    db.commit()
    return {"message": "Opportunity created", "id": row.id}


@router.post("/{opportunity_id}/update")
def update_opportunity(
    opportunity_id: int,
    data: CrmOpportunityUpdate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    row = db.query(CrmOpportunity).filter(CrmOpportunity.id == opportunity_id).first()
    if not row:
        raise HTTPException(status_code=404, detail="Opportunity not found")
    payload = data.model_dump(exclude_unset=True)
    for key, value in payload.items():
        setattr(row, key, value)
    db.commit()
    log_action(db, getattr(current_user, "username", None), "update", "crm_opportunity", row.id, row.stage)
    db.commit()
    return {"message": "Opportunity updated", "id": row.id}


@router.get("/summary")
def opportunity_summary(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    rows = db.query(CrmOpportunity).all()
    return {
        "opportunities_count": len(rows),
        "lead_count": sum(1 for r in rows if r.stage == "lead"),
        "qualified_count": sum(1 for r in rows if r.stage == "qualified"),
        "proposal_count": sum(1 for r in rows if r.stage == "proposal"),
        "negotiation_count": sum(1 for r in rows if r.stage == "negotiation"),
        "won_count": sum(1 for r in rows if r.stage == "won"),
        "lost_count": sum(1 for r in rows if r.stage == "lost"),
        "pipeline_total": sum(float(r.expected_value or 0) for r in rows if r.stage not in {"won", "lost"}),
        "weighted_pipeline_total": round(sum(float(r.expected_value or 0) * (float(r.probability_percent or 0) / 100.0) for r in rows if r.stage not in {"won", "lost"}), 2),
    }
