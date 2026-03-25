from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from backend.database import get_db
from backend.dependencies import get_current_user
from backend.models import Branch, Company, Warehouse

router = APIRouter(prefix="/scope", tags=["Scope"])


@router.get("/options")
def scope_options(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    return {
        "companies": [
            {"id": c.id, "name": c.name, "code": c.code}
            for c in db.query(Company).order_by(Company.name.asc()).all()
        ],
        "branches": [
            {"id": b.id, "name": b.name, "code": b.code, "company_id": b.company_id}
            for b in db.query(Branch).order_by(Branch.name.asc()).all()
        ],
        "warehouses": [
            {"id": w.id, "name": w.name, "company_id": getattr(w, "company_id", None), "branch_id": getattr(w, "branch_id", None)}
            for w in db.query(Warehouse).order_by(Warehouse.name.asc()).all()
        ],
    }
