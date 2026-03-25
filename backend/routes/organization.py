from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from backend.audit import log_action
from backend.database import get_db
from backend.dependencies import get_current_user, require_roles
from backend.models import Branch, Company
from backend.schemas import CompanyCreate, CompanyResponse, BranchCreate, BranchResponse

router = APIRouter(prefix="/organization", tags=["Organization"])


@router.post("/companies", response_model=CompanyResponse)
def create_company(
    data: CompanyCreate,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("Admin", "Manager")),
):
    exists = db.query(Company).filter((Company.name == data.name) | (Company.code == data.code)).first()
    if exists:
        raise HTTPException(status_code=400, detail="Company name or code already exists")

    company = Company(**data.model_dump())
    db.add(company)
    db.commit()
    db.refresh(company)
    log_action(db, getattr(current_user, "username", None), "create", "company", company.id, company.code)
    db.commit()
    return company


@router.get("/companies", response_model=list[CompanyResponse])
def get_companies(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    return db.query(Company).order_by(Company.id.asc()).all()


@router.post("/branches", response_model=BranchResponse)
def create_branch(
    data: BranchCreate,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("Admin", "Manager")),
):
    company = db.query(Company).filter(Company.id == data.company_id).first()
    if not company:
        raise HTTPException(status_code=404, detail="Company not found")

    branch = Branch(**data.model_dump())
    db.add(branch)
    db.commit()
    db.refresh(branch)
    log_action(db, getattr(current_user, "username", None), "create", "branch", branch.id, branch.code)
    db.commit()
    return branch


@router.get("/branches", response_model=list[BranchResponse])
def get_branches(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    return db.query(Branch).order_by(Branch.id.asc()).all()
