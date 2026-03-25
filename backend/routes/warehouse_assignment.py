from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from backend.audit import log_action
from backend.database import get_db
from backend.dependencies import get_current_user
from backend.models import Branch, Company, Warehouse

router = APIRouter(prefix="/warehouse-assignment", tags=["Warehouse Assignment"])


@router.get("/options")
def assignment_options(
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
            {
                "id": w.id,
                "name": w.name,
                "location": w.location,
                "company_id": getattr(w, "company_id", None),
                "branch_id": getattr(w, "branch_id", None),
            }
            for w in db.query(Warehouse).order_by(Warehouse.name.asc()).all()
        ],
    }


@router.post("/assign/{warehouse_id}")
def assign_warehouse(
    warehouse_id: int,
    payload: dict,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    warehouse = db.query(Warehouse).filter(Warehouse.id == warehouse_id).first()
    if not warehouse:
        raise HTTPException(status_code=404, detail="Warehouse not found")

    company_id = payload.get("company_id")
    branch_id = payload.get("branch_id")

    if company_id is not None:
        company = db.query(Company).filter(Company.id == company_id).first()
        if not company:
            raise HTTPException(status_code=404, detail="Company not found")
        warehouse.company_id = company_id

    if branch_id is not None:
        branch = db.query(Branch).filter(Branch.id == branch_id).first()
        if not branch:
            raise HTTPException(status_code=404, detail="Branch not found")
        warehouse.branch_id = branch_id
        if warehouse.company_id is None:
            warehouse.company_id = branch.company_id

    db.commit()
    db.refresh(warehouse)
    log_action(db, getattr(current_user, "username", None), "assign", "warehouse", warehouse.id, f"company={warehouse.company_id} branch={warehouse.branch_id}")
    db.commit()

    return {
        "message": "Warehouse assignment updated",
        "warehouse_id": warehouse.id,
        "company_id": warehouse.company_id,
        "branch_id": warehouse.branch_id,
    }
