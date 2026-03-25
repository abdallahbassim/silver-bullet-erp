from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from backend.database import get_db
from backend.dependencies import require_roles
from backend.models import AuditLog
from backend.schemas import AuditLogResponse

router = APIRouter(prefix="/audit", tags=["Audit"])


@router.get("/logs", response_model=list[AuditLogResponse])
def get_audit_logs(
    username: str | None = Query(default=None),
    entity_type: str | None = Query(default=None),
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("Admin", "Manager")),
):
    q = db.query(AuditLog)
    if username:
        q = q.filter(AuditLog.username == username)
    if entity_type:
        q = q.filter(AuditLog.entity_type == entity_type)
    return q.order_by(AuditLog.id.desc()).limit(500).all()
