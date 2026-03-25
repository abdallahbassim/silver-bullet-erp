from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from backend.database import get_db
from backend.dependencies import get_current_user
from backend.models import Branch, Company, User, UserScope, Warehouse

router = APIRouter(prefix="/permissions", tags=["Permissions"])


def _user_role_name(user):
    role = getattr(user, "role", None)
    if isinstance(role, str):
        return role
    return getattr(role, "name", None) or getattr(user, "role_name", None) or ""


def _scope_for_user(db: Session, user_id: int):
    return db.query(UserScope).filter(UserScope.user_id == user_id).first()


def _allowed_transfer_roles():
    return {"Admin", "Manager", "Inventory", "Warehouse"}


@router.get("/transfer-approval-check")
def transfer_approval_check(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    role_name = _user_role_name(current_user)
    scope = _scope_for_user(db, current_user.id)
    allowed = bool(scope.can_approve_transfers) if scope else role_name in _allowed_transfer_roles()
    return {
        "username": getattr(current_user, "username", None),
        "role": role_name,
        "company_id": scope.company_id if scope else None,
        "branch_id": scope.branch_id if scope else None,
        "warehouse_id": scope.warehouse_id if scope else None,
        "can_approve_transfer": allowed,
    }


@router.get("/scope-users")
def scope_users(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    users = db.query(User).order_by(User.id.asc()).all()
    scopes = {s.user_id: s for s in db.query(UserScope).all()}
    return [
        {
            "id": u.id,
            "username": getattr(u, "username", None),
            "full_name": getattr(u, "full_name", None),
            "role": _user_role_name(u),
            "company_id": scopes[u.id].company_id if u.id in scopes else None,
            "branch_id": scopes[u.id].branch_id if u.id in scopes else None,
            "warehouse_id": scopes[u.id].warehouse_id if u.id in scopes else None,
        }
        for u in users
    ]


@router.get("/scope-options")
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


@router.post("/validate-transfer-approval")
def validate_transfer_approval(
    payload: dict,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    role_name = _user_role_name(current_user)
    scope = _scope_for_user(db, current_user.id)
    allowed = bool(scope.can_approve_transfers) if scope else role_name in _allowed_transfer_roles()
    if not allowed:
        raise HTTPException(status_code=403, detail="You do not have permission to approve transfers")

    company_id = payload.get("company_id")
    branch_id = payload.get("branch_id")
    warehouse_id = payload.get("warehouse_id")

    return {
        "role": role_name,
        "allowed": True,
        "user_scope_company_id": scope.company_id if scope else None,
        "user_scope_branch_id": scope.branch_id if scope else None,
        "user_scope_warehouse_id": scope.warehouse_id if scope else None,
        "company_id": company_id,
        "branch_id": branch_id,
        "warehouse_id": warehouse_id,
        "note": "Persistent scope validation foundation is active",
    }
