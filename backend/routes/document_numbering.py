from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from backend.database import get_db
from backend.dependencies import get_current_user
from backend.models import Branch, Company, DocumentSequence
from backend.schemas import DocumentNumberPreviewRequest, DocumentSequenceCreate

router = APIRouter(prefix="/document-numbering", tags=["Document Numbering"])


def _format_number(prefix: str, next_number: int, padding: int):
    return f"{prefix}{str(int(next_number)).zfill(int(padding))}"


def _find_sequence(db: Session, document_type: str, company_id=None, branch_id=None):
    q = db.query(DocumentSequence).filter(DocumentSequence.document_type == document_type)
    if company_id is None:
        q = q.filter(DocumentSequence.company_id.is_(None))
    else:
        q = q.filter(DocumentSequence.company_id == company_id)
    if branch_id is None:
        q = q.filter(DocumentSequence.branch_id.is_(None))
    else:
        q = q.filter(DocumentSequence.branch_id == branch_id)
    return q.first()


def _get_or_create_default(db: Session, document_type: str, company_id=None, branch_id=None):
    row = _find_sequence(db, document_type, company_id, branch_id)
    if row:
        return row
    row = DocumentSequence(
        document_type=document_type,
        prefix=f"{document_type.upper()}-",
        next_number=1,
        padding=4,
        company_id=company_id,
        branch_id=branch_id,
        reset_rule="never",
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    return row


@router.get("/sequences")
def list_sequences(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    rows = db.query(DocumentSequence).order_by(DocumentSequence.document_type.asc(), DocumentSequence.id.asc()).all()
    return [
        {
            "id": r.id,
            "document_type": r.document_type,
            "prefix": r.prefix,
            "next_number": r.next_number,
            "padding": r.padding,
            "company_id": r.company_id,
            "branch_id": r.branch_id,
            "reset_rule": r.reset_rule,
            "preview": _format_number(r.prefix, r.next_number, r.padding),
        }
        for r in rows
    ]


@router.post("/sequences")
def create_or_update_sequence(
    data: DocumentSequenceCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    if data.next_number < 1:
        raise HTTPException(status_code=400, detail="next_number must be at least 1")
    if data.padding < 1:
        raise HTTPException(status_code=400, detail="padding must be at least 1")

    if data.company_id is not None and not db.query(Company).filter(Company.id == data.company_id).first():
        raise HTTPException(status_code=404, detail="Company not found")
    if data.branch_id is not None and not db.query(Branch).filter(Branch.id == data.branch_id).first():
        raise HTTPException(status_code=404, detail="Branch not found")

    row = _find_sequence(db, data.document_type, data.company_id, data.branch_id)
    if not row:
        row = DocumentSequence(
            document_type=data.document_type,
            company_id=data.company_id,
            branch_id=data.branch_id,
        )
        db.add(row)

    row.prefix = data.prefix
    row.next_number = int(data.next_number)
    row.padding = int(data.padding)
    row.reset_rule = data.reset_rule
    db.commit()
    db.refresh(row)

    return {
        "message": "Document sequence saved",
        "id": row.id,
        "preview": _format_number(row.prefix, row.next_number, row.padding),
    }


@router.post("/preview")
def preview_number(
    data: DocumentNumberPreviewRequest,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    row = _get_or_create_default(db, data.document_type, data.company_id, data.branch_id)
    return {
        "document_type": row.document_type,
        "company_id": row.company_id,
        "branch_id": row.branch_id,
        "preview": _format_number(row.prefix, row.next_number, row.padding),
        "next_number": row.next_number,
        "padding": row.padding,
        "reset_rule": row.reset_rule,
    }


@router.post("/consume")
def consume_number(
    payload: dict,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    document_type = payload.get("document_type")
    company_id = payload.get("company_id")
    branch_id = payload.get("branch_id")
    if not document_type:
        raise HTTPException(status_code=400, detail="document_type is required")

    row = _get_or_create_default(db, document_type, company_id, branch_id)
    current = _format_number(row.prefix, row.next_number, row.padding)
    row.next_number += 1
    db.commit()
    return {
        "document_number": current,
        "next_preview": _format_number(row.prefix, row.next_number, row.padding),
    }
