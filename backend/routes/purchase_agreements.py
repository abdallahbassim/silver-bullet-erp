from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from backend.audit import log_action
from backend.database import get_db
from backend.dependencies import get_current_user
from backend.models import (
    Branch,
    Company,
    Product,
    PurchaseAgreement,
    PurchaseAgreementItem,
    Supplier,
)
from backend.schemas import PurchaseAgreementCreate, PurchaseAgreementUpdate

router = APIRouter(prefix="/purchase-agreements", tags=["Purchase Agreements"])


@router.get("/")
def list_purchase_agreements(
    status: str | None = None,
    supplier_id: int | None = None,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    q = db.query(PurchaseAgreement)
    if status:
        q = q.filter(PurchaseAgreement.status == status)
    if supplier_id is not None:
        q = q.filter(PurchaseAgreement.supplier_id == supplier_id)

    rows = q.order_by(PurchaseAgreement.id.desc()).all()
    items = db.query(PurchaseAgreementItem).all()
    by_agreement = {}
    for item in items:
        by_agreement.setdefault(item.agreement_id, []).append(item)

    return [
        {
            "id": r.id,
            "agreement_code": r.agreement_code,
            "supplier_id": r.supplier_id,
            "company_id": r.company_id,
            "branch_id": r.branch_id,
            "start_date": r.start_date.isoformat() if r.start_date else None,
            "end_date": r.end_date.isoformat() if r.end_date else None,
            "payment_terms": r.payment_terms,
            "currency_code": r.currency_code,
            "status": r.status,
            "notes": r.notes,
            "created_at": r.created_at.isoformat() if r.created_at else None,
            "items": [
                {
                    "id": x.id,
                    "product_id": x.product_id,
                    "agreed_price": float(x.agreed_price or 0),
                    "min_qty": float(x.min_qty or 0),
                    "lead_time_days": int(x.lead_time_days or 0),
                    "notes": x.notes,
                }
                for x in by_agreement.get(r.id, [])
            ],
        }
        for r in rows
    ]


@router.post("/")
def create_purchase_agreement(
    data: PurchaseAgreementCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    if db.query(PurchaseAgreement).filter(PurchaseAgreement.agreement_code == data.agreement_code).first():
        raise HTTPException(status_code=400, detail="agreement_code already exists")
    if not db.query(Supplier).filter(Supplier.id == data.supplier_id).first():
        raise HTTPException(status_code=404, detail="Supplier not found")
    if data.company_id and not db.query(Company).filter(Company.id == data.company_id).first():
        raise HTTPException(status_code=404, detail="Company not found")
    if data.branch_id and not db.query(Branch).filter(Branch.id == data.branch_id).first():
        raise HTTPException(status_code=404, detail="Branch not found")

    row = PurchaseAgreement(
        agreement_code=data.agreement_code,
        supplier_id=data.supplier_id,
        company_id=data.company_id,
        branch_id=data.branch_id,
        start_date=data.start_date,
        end_date=data.end_date,
        payment_terms=data.payment_terms,
        currency_code=data.currency_code,
        status="draft",
        notes=data.notes,
    )
    db.add(row)
    db.flush()

    for item in data.items:
        if not db.query(Product).filter(Product.id == item.product_id).first():
            raise HTTPException(status_code=404, detail=f"Product not found: {item.product_id}")
        db.add(PurchaseAgreementItem(
            agreement_id=row.id,
            product_id=item.product_id,
            agreed_price=float(item.agreed_price or 0),
            min_qty=float(item.min_qty or 0),
            lead_time_days=int(item.lead_time_days or 0),
            notes=item.notes,
        ))

    db.commit()
    db.refresh(row)
    log_action(db, getattr(current_user, "username", None), "create", "purchase_agreement", row.id, row.agreement_code)
    db.commit()
    return {"message": "Purchase agreement created", "id": row.id}


@router.post("/{agreement_id}/update")
def update_purchase_agreement(
    agreement_id: int,
    data: PurchaseAgreementUpdate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    row = db.query(PurchaseAgreement).filter(PurchaseAgreement.id == agreement_id).first()
    if not row:
        raise HTTPException(status_code=404, detail="Purchase agreement not found")
    payload = data.model_dump(exclude_unset=True)
    for key, value in payload.items():
        setattr(row, key, value)
    db.commit()
    log_action(db, getattr(current_user, "username", None), "update", "purchase_agreement", row.id, row.status)
    db.commit()
    return {"message": "Purchase agreement updated", "id": row.id}


@router.get("/summary")
def purchase_agreement_summary(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    rows = db.query(PurchaseAgreement).all()
    items = db.query(PurchaseAgreementItem).all()
    return {
        "agreements_count": len(rows),
        "draft_count": sum(1 for r in rows if r.status == "draft"),
        "active_count": sum(1 for r in rows if r.status == "active"),
        "expired_count": sum(1 for r in rows if r.status == "expired"),
        "closed_count": sum(1 for r in rows if r.status == "closed"),
        "items_count": len(items),
        "average_agreed_price": round(sum(float(i.agreed_price or 0) for i in items) / len(items), 2) if items else 0,
    }
