from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from backend.audit import log_action
from backend.database import get_db
from backend.dependencies import get_current_user
from backend.models import (
    ApprovalRequest,
    DraftPurchaseOrder,
    DraftPurchaseOrderItem,
    Product,
    PurchaseRequest,
    PurchaseRequestItem,
    Supplier,
    Warehouse,
)
from backend.schemas import PurchaseRequestCreate

router = APIRouter(prefix="/purchase-requests", tags=["Purchase Requests"])


@router.get("/")
def list_purchase_requests(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    rows = db.query(PurchaseRequest).order_by(PurchaseRequest.id.desc()).all()
    items = db.query(PurchaseRequestItem).all()
    by_req = {}
    for item in items:
        by_req.setdefault(item.purchase_request_id, []).append(item)
    return [
        {
            "id": r.id,
            "requested_by_user_id": r.requested_by_user_id,
            "supplier_id": r.supplier_id,
            "warehouse_id": r.warehouse_id,
            "status": r.status,
            "notes": r.notes,
            "total_estimated_cost": r.total_estimated_cost,
            "created_at": r.created_at.isoformat() if r.created_at else None,
            "items": [
                {
                    "id": i.id,
                    "product_id": i.product_id,
                    "quantity": i.quantity,
                    "estimated_unit_cost": i.estimated_unit_cost,
                    "estimated_total_cost": i.estimated_total_cost,
                }
                for i in by_req.get(r.id, [])
            ],
        }
        for r in rows
    ]


@router.post("/")
def create_purchase_request(
    data: PurchaseRequestCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    if data.supplier_id and not db.query(Supplier).filter(Supplier.id == data.supplier_id).first():
        raise HTTPException(status_code=404, detail="Supplier not found")
    if data.warehouse_id and not db.query(Warehouse).filter(Warehouse.id == data.warehouse_id).first():
        raise HTTPException(status_code=404, detail="Warehouse not found")
    if not data.items:
        raise HTTPException(status_code=400, detail="At least one item is required")

    req = PurchaseRequest(
        requested_by_user_id=getattr(current_user, "id", None),
        supplier_id=data.supplier_id,
        warehouse_id=data.warehouse_id,
        status="draft",
        notes=data.notes,
        total_estimated_cost=0,
    )
    db.add(req)
    db.flush()

    total = 0.0
    for item in data.items:
        product = db.query(Product).filter(Product.id == item.product_id).first()
        if not product:
            raise HTTPException(status_code=404, detail=f"Product {item.product_id} not found")
        line_total = float(item.quantity) * float(item.estimated_unit_cost)
        total += line_total
        db.add(PurchaseRequestItem(
            purchase_request_id=req.id,
            product_id=item.product_id,
            quantity=item.quantity,
            estimated_unit_cost=float(item.estimated_unit_cost),
            estimated_total_cost=line_total,
        ))

    req.total_estimated_cost = total
    db.commit()
    db.refresh(req)
    log_action(db, getattr(current_user, "username", None), "create", "purchase_request", req.id, req.status)
    db.commit()
    return {"message": "Purchase request created", "id": req.id}


@router.post("/{request_id}/submit")
def submit_purchase_request(
    request_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    req = db.query(PurchaseRequest).filter(PurchaseRequest.id == request_id).first()
    if not req:
        raise HTTPException(status_code=404, detail="Purchase request not found")
    req.status = "submitted"
    db.commit()

    approval = ApprovalRequest(
        approval_type="purchase_request",
        reference_type="purchase_request",
        reference_id=req.id,
        requested_by_user_id=getattr(current_user, "id", None),
        status="pending",
        level_required=1,
        current_level=1,
        title=f"Purchase request #{req.id}",
        notes=req.notes,
    )
    db.add(approval)
    db.commit()

    log_action(db, getattr(current_user, "username", None), "submit", "purchase_request", req.id, req.status)
    db.commit()
    return {"message": "Purchase request submitted", "id": req.id}


@router.post("/{request_id}/approve")
def approve_purchase_request(
    request_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    req = db.query(PurchaseRequest).filter(PurchaseRequest.id == request_id).first()
    if not req:
        raise HTTPException(status_code=404, detail="Purchase request not found")
    req.status = "approved"
    db.commit()
    log_action(db, getattr(current_user, "username", None), "approve", "purchase_request", req.id, req.status)
    db.commit()
    return {"message": "Purchase request approved", "id": req.id}


@router.post("/{request_id}/to-draft-po")
def convert_purchase_request_to_draft_po(
    request_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    req = db.query(PurchaseRequest).filter(PurchaseRequest.id == request_id).first()
    if not req:
        raise HTTPException(status_code=404, detail="Purchase request not found")
    if req.status not in {"approved", "submitted", "draft"}:
        raise HTTPException(status_code=400, detail="Purchase request cannot be converted")

    items = db.query(PurchaseRequestItem).filter(PurchaseRequestItem.purchase_request_id == req.id).all()
    if not items:
        raise HTTPException(status_code=400, detail="Purchase request has no items")

    draft = DraftPurchaseOrder(
        supplier_id=req.supplier_id,
        warehouse_id=req.warehouse_id,
        status="draft",
        notes=f"Converted from purchase request #{req.id}",
        total_estimated_cost=0,
    )
    db.add(draft)
    db.flush()

    total = 0.0
    for item in items:
        line_total = float(item.quantity) * float(item.estimated_unit_cost)
        total += line_total
        db.add(DraftPurchaseOrderItem(
            draft_purchase_order_id=draft.id,
            product_id=item.product_id,
            quantity=item.quantity,
            estimated_unit_cost=float(item.estimated_unit_cost),
            estimated_total_cost=line_total,
        ))

    draft.total_estimated_cost = total
    req.status = "converted"
    db.commit()
    log_action(db, getattr(current_user, "username", None), "convert", "purchase_request", req.id, f"draft_po={draft.id}")
    db.commit()
    return {"message": "Purchase request converted to draft PO", "purchase_request_id": req.id, "draft_purchase_order_id": draft.id}


@router.post("/{request_id}/reject")
def reject_purchase_request(
    request_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    req = db.query(PurchaseRequest).filter(PurchaseRequest.id == request_id).first()
    if not req:
        raise HTTPException(status_code=404, detail="Purchase request not found")
    req.status = "rejected"
    db.commit()
    log_action(db, getattr(current_user, "username", None), "reject", "purchase_request", req.id, req.status)
    db.commit()
    return {"message": "Purchase request rejected", "id": req.id}
