from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from backend.audit import log_action
from backend.database import get_db
from backend.dependencies import get_current_user
from backend.models import (
    Customer,
    Product,
    ReturnRequest,
    ReturnRequestItem,
    Supplier,
    Warehouse,
)
from backend.schemas import ReturnRequestCreate, ReturnRequestUpdate

router = APIRouter(prefix="/returns-management", tags=["Returns Management"])


@router.get("/")
def list_returns(
    status: str | None = None,
    return_type: str | None = None,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    q = db.query(ReturnRequest)
    if status:
        q = q.filter(ReturnRequest.status == status)
    if return_type:
        q = q.filter(ReturnRequest.return_type == return_type)
    rows = q.order_by(ReturnRequest.id.desc()).all()
    items = db.query(ReturnRequestItem).all()
    by_req = {}
    for item in items:
        by_req.setdefault(item.return_request_id, []).append(item)
    return [
        {
            "id": r.id,
            "return_code": r.return_code,
            "return_type": r.return_type,
            "customer_id": r.customer_id,
            "supplier_id": r.supplier_id,
            "warehouse_id": r.warehouse_id,
            "status": r.status,
            "reason": r.reason,
            "total_amount": float(r.total_amount or 0),
            "notes": r.notes,
            "created_at": r.created_at.isoformat() if r.created_at else None,
            "items": [
                {
                    "id": x.id,
                    "product_id": x.product_id,
                    "quantity": float(x.quantity or 0),
                    "unit_price": float(x.unit_price or 0),
                    "line_total": float(x.line_total or 0),
                    "reason": x.reason,
                }
                for x in by_req.get(r.id, [])
            ],
        }
        for r in rows
    ]


@router.post("/")
def create_return(
    data: ReturnRequestCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    if db.query(ReturnRequest).filter(ReturnRequest.return_code == data.return_code).first():
        raise HTTPException(status_code=400, detail="return_code already exists")
    if data.return_type == "customer_return" and data.customer_id and not db.query(Customer).filter(Customer.id == data.customer_id).first():
        raise HTTPException(status_code=404, detail="Customer not found")
    if data.return_type == "supplier_return" and data.supplier_id and not db.query(Supplier).filter(Supplier.id == data.supplier_id).first():
        raise HTTPException(status_code=404, detail="Supplier not found")
    if data.warehouse_id and not db.query(Warehouse).filter(Warehouse.id == data.warehouse_id).first():
        raise HTTPException(status_code=404, detail="Warehouse not found")
    if not data.items:
        raise HTTPException(status_code=400, detail="At least one return item is required")

    row = ReturnRequest(
        return_code=data.return_code,
        return_type=data.return_type,
        customer_id=data.customer_id,
        supplier_id=data.supplier_id,
        warehouse_id=data.warehouse_id,
        status="draft",
        reason=data.reason,
        notes=data.notes,
    )
    db.add(row)
    db.flush()

    total_amount = 0
    for item in data.items:
        if not db.query(Product).filter(Product.id == item.product_id).first():
            raise HTTPException(status_code=404, detail=f"Product not found: {item.product_id}")
        qty = float(item.quantity or 0)
        price = float(item.unit_price or 0)
        line_total = qty * price
        total_amount += line_total
        db.add(ReturnRequestItem(
            return_request_id=row.id,
            product_id=item.product_id,
            quantity=qty,
            unit_price=price,
            line_total=line_total,
            reason=item.reason,
        ))

    row.total_amount = total_amount
    db.commit()
    db.refresh(row)
    log_action(db, getattr(current_user, "username", None), "create", "return_request", row.id, row.return_code)
    db.commit()
    return {"message": "Return request created", "id": row.id}


@router.post("/{return_id}/update")
def update_return(
    return_id: int,
    data: ReturnRequestUpdate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    row = db.query(ReturnRequest).filter(ReturnRequest.id == return_id).first()
    if not row:
        raise HTTPException(status_code=404, detail="Return request not found")
    payload = data.model_dump(exclude_unset=True)
    for key, value in payload.items():
        setattr(row, key, value)
    db.commit()
    log_action(db, getattr(current_user, "username", None), "update", "return_request", row.id, row.status)
    db.commit()
    return {"message": "Return request updated", "id": row.id}


@router.get("/summary")
def return_summary(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    rows = db.query(ReturnRequest).all()
    return {
        "returns_count": len(rows),
        "draft_count": sum(1 for r in rows if r.status == "draft"),
        "approved_count": sum(1 for r in rows if r.status == "approved"),
        "rejected_count": sum(1 for r in rows if r.status == "rejected"),
        "completed_count": sum(1 for r in rows if r.status == "completed"),
        "customer_return_count": sum(1 for r in rows if r.return_type == "customer_return"),
        "supplier_return_count": sum(1 for r in rows if r.return_type == "supplier_return"),
        "total_amount": sum(float(r.total_amount or 0) for r in rows),
    }
