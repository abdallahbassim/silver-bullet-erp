from sqlalchemy.orm import Session
from backend.models import AuditLog

def log_action(db: Session, username: str | None, action: str, entity_type: str, entity_id: int | None = None, details: str | None = None):
    entry = AuditLog(
        username=username,
        action=action,
        entity_type=entity_type,
        entity_id=entity_id,
        details=details,
    )
    db.add(entry)
