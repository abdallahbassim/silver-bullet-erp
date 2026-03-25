from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from backend.audit import log_action
from backend.database import get_db
from backend.dependencies import get_current_user
from backend.models import EmployeeDocument, EmployeeMaster
from backend.schemas import EmployeeDocumentCreate, EmployeeDocumentUpdate

router = APIRouter(prefix="/employee-documents", tags=["Employee Documents"])


def _effective_status(row: EmployeeDocument):
    if row.expiry_date and row.expiry_date < datetime.utcnow() and row.status == "active":
        return "expired"
    return row.status


@router.get("/")
def list_employee_documents(
    employee_id: int | None = None,
    document_type: str | None = None,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    q = db.query(EmployeeDocument)
    if employee_id is not None:
        q = q.filter(EmployeeDocument.employee_id == employee_id)
    if document_type:
        q = q.filter(EmployeeDocument.document_type == document_type)
    rows = q.order_by(EmployeeDocument.id.desc()).all()
    return [
        {
            "id": r.id,
            "employee_id": r.employee_id,
            "document_type": r.document_type,
            "title": r.title,
            "file_path": r.file_path,
            "expiry_date": r.expiry_date.isoformat() if r.expiry_date else None,
            "status": _effective_status(r),
            "notes": r.notes,
            "created_at": r.created_at.isoformat() if r.created_at else None,
        }
        for r in rows
    ]


@router.post("/")
def create_employee_document(
    data: EmployeeDocumentCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    employee = db.query(EmployeeMaster).filter(EmployeeMaster.id == data.employee_id).first()
    if not employee:
        raise HTTPException(status_code=404, detail="Employee not found")

    row = EmployeeDocument(
        employee_id=data.employee_id,
        document_type=data.document_type,
        title=data.title,
        file_path=data.file_path,
        expiry_date=data.expiry_date,
        status="active",
        notes=data.notes,
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    log_action(db, getattr(current_user, "username", None), "create", "employee_document", row.id, row.document_type)
    db.commit()
    return {"message": "Employee document created", "id": row.id}


@router.post("/{document_id}/update")
def update_employee_document(
    document_id: int,
    data: EmployeeDocumentUpdate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    row = db.query(EmployeeDocument).filter(EmployeeDocument.id == document_id).first()
    if not row:
        raise HTTPException(status_code=404, detail="Employee document not found")

    payload = data.model_dump(exclude_unset=True)
    for key, value in payload.items():
        setattr(row, key, value)

    db.commit()
    log_action(db, getattr(current_user, "username", None), "update", "employee_document", row.id, row.document_type)
    db.commit()
    return {"message": "Employee document updated", "id": row.id}


@router.get("/summary")
def employee_document_summary(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    rows = db.query(EmployeeDocument).all()
    expired = 0
    active = 0
    archived = 0
    by_type = {}
    for r in rows:
        status = _effective_status(r)
        if status == "expired":
            expired += 1
        elif status == "archived":
            archived += 1
        else:
            active += 1
        by_type[r.document_type] = by_type.get(r.document_type, 0) + 1

    return {
        "documents_count": len(rows),
        "active_count": active,
        "expired_count": expired,
        "archived_count": archived,
        "by_type": [{"name": k, "count": v} for k, v in sorted(by_type.items(), key=lambda x: x[1], reverse=True)],
    }
