from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from backend.audit import log_action
from backend.database import get_db
from backend.dependencies import get_current_user
from backend.models import Customer, DocumentMessageLog, Quotation, Sale, SalesOrder
from backend.schemas import DocumentMessageCreate

router = APIRouter(prefix="/document-messages", tags=["Document Messages"])


def _document_exists(db: Session, document_type: str, document_id: int):
    if document_type == "sale":
        return db.query(Sale).filter(Sale.id == document_id).first()
    if document_type == "quotation":
        return db.query(Quotation).filter(Quotation.id == document_id).first()
    if document_type == "sales_order":
        return db.query(SalesOrder).filter(SalesOrder.id == document_id).first()
    return None


@router.get("/logs")
def list_document_logs(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    rows = db.query(DocumentMessageLog).order_by(DocumentMessageLog.id.desc()).all()
    return [
        {
            "id": r.id,
            "channel": r.channel,
            "recipient": r.recipient,
            "document_type": r.document_type,
            "document_id": r.document_id,
            "subject": r.subject,
            "message": r.message,
            "status": r.status,
            "created_at": r.created_at.isoformat() if r.created_at else None,
        }
        for r in rows
    ]


@router.post("/send")
def send_document_message(
    data: DocumentMessageCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    if data.channel not in {"email", "whatsapp"}:
        raise HTTPException(status_code=400, detail="channel must be email or whatsapp")

    doc = _document_exists(db, data.document_type, data.document_id)
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")

    row = DocumentMessageLog(
        channel=data.channel,
        recipient=data.recipient,
        document_type=data.document_type,
        document_id=data.document_id,
        subject=data.subject,
        message=data.message,
        status="sent",
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    log_action(db, getattr(current_user, "username", None), "send", "document_message", row.id, f"{row.channel}:{row.document_type}:{row.document_id}")
    db.commit()

    return {
        "message": f"{data.document_type} sent via {data.channel}",
        "id": row.id,
        "status": row.status,
    }


@router.get("/templates")
def message_templates(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    return {
        "templates": [
            {
                "document_type": "quotation",
                "channel": "email",
                "subject": "Your quotation is ready",
                "message": "Dear customer, please find your quotation attached / ready in the system.",
            },
            {
                "document_type": "sale",
                "channel": "email",
                "subject": "Your invoice is ready",
                "message": "Dear customer, your invoice is ready. Thank you for your business.",
            },
            {
                "document_type": "sales_order",
                "channel": "whatsapp",
                "subject": None,
                "message": "Your sales order is confirmed. Thank you.",
            },
        ]
    }
