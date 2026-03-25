from fastapi import HTTPException
from sqlalchemy.orm import Session

from backend.models import UserScope, Warehouse


def get_user_scope(db: Session, user_id: int):
    return db.query(UserScope).filter(UserScope.user_id == user_id).first()


def warehouse_within_scope(scope, warehouse):
    if not scope:
        return True
    if scope.warehouse_id and scope.warehouse_id != warehouse.id:
        return False
    if scope.branch_id and scope.branch_id != getattr(warehouse, "branch_id", None):
        return False
    if scope.company_id and scope.company_id != getattr(warehouse, "company_id", None):
        return False
    return True


def enforce_warehouse_scope(db: Session, user_id: int, warehouse_id: int):
    warehouse = db.query(Warehouse).filter(Warehouse.id == warehouse_id).first()
    if not warehouse:
        raise HTTPException(status_code=404, detail="Warehouse not found")
    scope = get_user_scope(db, user_id)
    if scope and not warehouse_within_scope(scope, warehouse):
        raise HTTPException(status_code=403, detail="Selected warehouse is outside your assigned scope")
    return warehouse
