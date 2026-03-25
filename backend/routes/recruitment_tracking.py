from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from backend.audit import log_action
from backend.database import get_db
from backend.dependencies import get_current_user
from backend.models import ApplicantTracking, Branch, Company, JobOpening
from backend.schemas import ApplicantTrackingCreate, ApplicantTrackingUpdate, JobOpeningCreate

router = APIRouter(prefix="/recruitment-tracking", tags=["Recruitment Tracking"])


@router.get("/jobs")
def list_job_openings(
    status: str | None = None,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    q = db.query(JobOpening)
    if status:
        q = q.filter(JobOpening.status == status)
    rows = q.order_by(JobOpening.id.desc()).all()
    return [
        {
            "id": r.id,
            "title": r.title,
            "department": r.department,
            "company_id": r.company_id,
            "branch_id": r.branch_id,
            "status": r.status,
            "openings_count": r.openings_count,
            "description": r.description,
            "created_at": r.created_at.isoformat() if r.created_at else None,
        }
        for r in rows
    ]


@router.post("/jobs")
def create_job_opening(
    data: JobOpeningCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    if data.company_id and not db.query(Company).filter(Company.id == data.company_id).first():
        raise HTTPException(status_code=404, detail="Company not found")
    if data.branch_id and not db.query(Branch).filter(Branch.id == data.branch_id).first():
        raise HTTPException(status_code=404, detail="Branch not found")
    if int(data.openings_count or 0) <= 0:
        raise HTTPException(status_code=400, detail="openings_count must be greater than 0")

    row = JobOpening(**data.model_dump(), status="open")
    db.add(row)
    db.commit()
    db.refresh(row)
    log_action(db, getattr(current_user, "username", None), "create", "job_opening", row.id, row.title)
    db.commit()
    return {"message": "Job opening created", "id": row.id}


@router.get("/applicants")
def list_applicants(
    job_opening_id: int | None = None,
    current_stage: str | None = None,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    q = db.query(ApplicantTracking)
    if job_opening_id is not None:
        q = q.filter(ApplicantTracking.job_opening_id == job_opening_id)
    if current_stage:
        q = q.filter(ApplicantTracking.current_stage == current_stage)
    rows = q.order_by(ApplicantTracking.id.desc()).all()
    return [
        {
            "id": r.id,
            "job_opening_id": r.job_opening_id,
            "full_name": r.full_name,
            "mobile": r.mobile,
            "email": r.email,
            "cv_path": r.cv_path,
            "current_stage": r.current_stage,
            "rating": float(r.rating or 0),
            "notes": r.notes,
            "created_at": r.created_at.isoformat() if r.created_at else None,
        }
        for r in rows
    ]


@router.post("/applicants")
def create_applicant(
    data: ApplicantTrackingCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    if not db.query(JobOpening).filter(JobOpening.id == data.job_opening_id).first():
        raise HTTPException(status_code=404, detail="Job opening not found")

    row = ApplicantTracking(**data.model_dump())
    db.add(row)
    db.commit()
    db.refresh(row)
    log_action(db, getattr(current_user, "username", None), "create", "applicant", row.id, row.current_stage)
    db.commit()
    return {"message": "Applicant created", "id": row.id}


@router.post("/applicants/{applicant_id}/update")
def update_applicant(
    applicant_id: int,
    data: ApplicantTrackingUpdate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    row = db.query(ApplicantTracking).filter(ApplicantTracking.id == applicant_id).first()
    if not row:
        raise HTTPException(status_code=404, detail="Applicant not found")

    payload = data.model_dump(exclude_unset=True)
    for key, value in payload.items():
        setattr(row, key, value)

    db.commit()
    log_action(db, getattr(current_user, "username", None), "update", "applicant", row.id, row.current_stage)
    db.commit()
    return {"message": "Applicant updated", "id": row.id}


@router.get("/summary")
def recruitment_summary(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    jobs = db.query(JobOpening).all()
    applicants = db.query(ApplicantTracking).all()
    return {
        "job_openings_count": len(jobs),
        "open_jobs": sum(1 for j in jobs if j.status == "open"),
        "applicants_count": len(applicants),
        "applied_count": sum(1 for a in applicants if a.current_stage == "applied"),
        "interview_count": sum(1 for a in applicants if a.current_stage == "interview"),
        "offer_count": sum(1 for a in applicants if a.current_stage == "offer"),
        "hired_count": sum(1 for a in applicants if a.current_stage == "hired"),
        "rejected_count": sum(1 for a in applicants if a.current_stage == "rejected"),
    }
