from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from backend.audit import log_action
from backend.database import get_db
from backend.dependencies import get_current_user
from backend.models import Branch, Company, User, UserScope, Warehouse
from backend.schemas import UserScopeCreate, UserScopeResponse

router = APIRouter(prefix="/user-scope", tags=["User Scope"])


def _role_name(user):
    role = getattr(user, "role", None)
    if isinstance(role, str):
        return role
    return getattr(role, "name", None) or getattr(user, "role_name", None) or ""


def _can_manage(current_user, db: Session):
    if _role_name(current_user) in {"Admin", "Manager"}:
        return True
    scope = db.query(UserScope).filter(UserScope.user_id == current_user.id).first()
    return bool(scope and scope.can_manage_scope)


@router.get("/options")
def scope_options(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    return {
        "users": [
            {"id": u.id, "username": getattr(u, "username", None), "full_name": getattr(u, "full_name", None)}
            for u in db.query(User).order_by(User.id.asc()).all()
        ],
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


@router.get("/assignments", response_model=list[UserScopeResponse])
def get_assignments(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    return db.query(UserScope).order_by(UserScope.id.asc()).all()


@router.post("/assign", response_model=UserScopeResponse)
def assign_scope(
    data: UserScopeCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    if not _can_manage(current_user, db):
        raise HTTPException(status_code=403, detail="You do not have permission to manage scope assignments")

    user = db.query(User).filter(User.id == data.user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    if data.company_id is not None and not db.query(Company).filter(Company.id == data.company_id).first():
        raise HTTPException(status_code=404, detail="Company not found")
    if data.branch_id is not None and not db.query(Branch).filter(Branch.id == data.branch_id).first():
        raise HTTPException(status_code=404, detail="Branch not found")
    if data.warehouse_id is not None and not db.query(Warehouse).filter(Warehouse.id == data.warehouse_id).first():
        raise HTTPException(status_code=404, detail="Warehouse not found")

    existing = db.query(UserScope).filter(UserScope.user_id == data.user_id).first()
    if existing:
        existing.company_id = data.company_id
        existing.branch_id = data.branch_id
        existing.warehouse_id = data.warehouse_id
        existing.can_approve_transfers = data.can_approve_transfers
        existing.can_manage_scope = data.can_manage_scope
        row = existing
    else:
        row = UserScope(**data.model_dump())
        db.add(row)

    db.commit()
    db.refresh(row)
    log_action(db, getattr(current_user, "username", None), "assign_scope", "user_scope", row.id, f"user={row.user_id}")
    db.commit()
    return row


@router.get("/my-scope")
def my_scope(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    role_name = _role_name(current_user)
    row = db.query(UserScope).filter(UserScope.user_id == current_user.id).first()
    return {
        "user_id": current_user.id,
        "role": role_name,
        "company_id": row.company_id if row else None,
        "branch_id": row.branch_id if row else None,
        "warehouse_id": row.warehouse_id if row else None,
        "can_approve_transfers": bool(row.can_approve_transfers) if row else role_name in {"Admin", "Manager", "Inventory", "Warehouse"},
        "can_manage_scope": bool(row.can_manage_scope) if row else role_name in {"Admin", "Manager"},
    }
