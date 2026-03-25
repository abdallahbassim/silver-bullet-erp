from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from backend.database import get_db
from backend.dependencies import get_current_user
from backend.models import AuditLog

router = APIRouter(prefix="/audit-compliance", tags=["Audit Compliance"])


@router.get("/logs")
def list_audit_logs(
    username: str | None = None,
    action: str | None = None,
    entity_type: str | None = None,
    entity_id: int | None = None,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    q = db.query(AuditLog)
    if username:
        q = q.filter(AuditLog.username == username)
    if action:
        q = q.filter(AuditLog.action == action)
    if entity_type:
        q = q.filter(AuditLog.entity_type == entity_type)
    if entity_id is not None:
        q = q.filter(AuditLog.entity_id == entity_id)
    rows = q.order_by(AuditLog.id.desc()).all()
    return [
        {
            "id": r.id,
            "username": r.username,
            "action": r.action,
            "entity_type": r.entity_type,
            "entity_id": r.entity_id,
            "details": r.details,
            "created_at": r.created_at.isoformat() if r.created_at else None,
        }
        for r in rows
    ]


@router.get("/summary")
def audit_summary(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    rows = db.query(AuditLog).all()
    by_action = {}
    by_entity = {}
    by_user = {}

    for r in rows:
        by_action[r.action or "unknown"] = by_action.get(r.action or "unknown", 0) + 1
        by_entity[r.entity_type or "unknown"] = by_entity.get(r.entity_type or "unknown", 0) + 1
        by_user[r.username or "unknown"] = by_user.get(r.username or "unknown", 0) + 1

    return {
        "total_logs": len(rows),
        "actions": [{"name": k, "count": v} for k, v in sorted(by_action.items(), key=lambda x: x[1], reverse=True)],
        "entities": [{"name": k, "count": v} for k, v in sorted(by_entity.items(), key=lambda x: x[1], reverse=True)],
        "users": [{"name": k, "count": v} for k, v in sorted(by_user.items(), key=lambda x: x[1], reverse=True)],
    }
