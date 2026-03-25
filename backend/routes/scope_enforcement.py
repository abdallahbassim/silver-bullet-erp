from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from backend.database import get_db
from backend.dependencies import get_current_user
from backend.models import Product, Purchase, Sale, Stock, UserScope, Warehouse

router = APIRouter(prefix="/scope-enforcement", tags=["Scope Enforcement"])


def _role_name(user):
    role = getattr(user, "role", None)
    if isinstance(role, str):
        return role
    return getattr(role, "name", None) or getattr(user, "role_name", None) or ""


def _scope_for_user(db: Session, user_id: int):
    return db.query(UserScope).filter(UserScope.user_id == user_id).first()


def _within_scope(scope, warehouse):
    if not scope:
        return True
    if scope.warehouse_id and scope.warehouse_id != warehouse.id:
        return False
    if scope.branch_id and scope.branch_id != getattr(warehouse, "branch_id", None):
        return False
    if scope.company_id and scope.company_id != getattr(warehouse, "company_id", None):
        return False
    return True


def _require_scope_for_warehouse(db: Session, current_user, warehouse_id: int):
    warehouse = db.query(Warehouse).filter(Warehouse.id == warehouse_id).first()
    if not warehouse:
        raise HTTPException(status_code=404, detail="Warehouse not found")
    role_name = _role_name(current_user)
    scope = _scope_for_user(db, current_user.id)
    if scope and not _within_scope(scope, warehouse):
        raise HTTPException(status_code=403, detail="Selected warehouse is outside your assigned scope")
    if not scope and role_name not in {"Admin", "Manager"}:
        # foundation: require explicit scope for non-admins in later versions
        return {"allowed": True, "warning": "No persisted scope found; admin-style access fallback used"}
    return {"allowed": True, "warning": None}


@router.post("/validate-sale")
def validate_sale_scope(
    payload: dict,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    warehouse_id = payload.get("warehouse_id")
    if not warehouse_id:
        raise HTTPException(status_code=400, detail="warehouse_id is required")
    result = _require_scope_for_warehouse(db, current_user, int(warehouse_id))
    return {"message": "Sale scope validated", **result}


@router.post("/validate-purchase")
def validate_purchase_scope(
    payload: dict,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    warehouse_id = payload.get("warehouse_id")
    if not warehouse_id:
        raise HTTPException(status_code=400, detail="warehouse_id is required")
    result = _require_scope_for_warehouse(db, current_user, int(warehouse_id))
    return {"message": "Purchase scope validated", **result}


@router.post("/validate-stock-adjustment")
def validate_stock_adjustment_scope(
    payload: dict,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    warehouse_id = payload.get("warehouse_id")
    if not warehouse_id:
        raise HTTPException(status_code=400, detail="warehouse_id is required")
    result = _require_scope_for_warehouse(db, current_user, int(warehouse_id))
    return {"message": "Stock adjustment scope validated", **result}


@router.get("/my-access")
def my_access(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    scope = _scope_for_user(db, current_user.id)
    warehouses = db.query(Warehouse).order_by(Warehouse.name.asc()).all()

    accessible = []
    for w in warehouses:
        if _within_scope(scope, w):
            accessible.append({
                "warehouse_id": w.id,
                "warehouse_name": w.name,
                "company_id": getattr(w, "company_id", None),
                "branch_id": getattr(w, "branch_id", None),
            })

    return {
        "user_id": current_user.id,
        "role": _role_name(current_user),
        "scope": {
            "company_id": scope.company_id if scope else None,
            "branch_id": scope.branch_id if scope else None,
            "warehouse_id": scope.warehouse_id if scope else None,
        },
        "accessible_warehouses": accessible,
    }
