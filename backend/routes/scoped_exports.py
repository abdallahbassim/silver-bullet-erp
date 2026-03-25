from io import BytesIO

import pandas as pd
from fastapi import APIRouter, Depends, Query
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session

from backend.database import get_db
from backend.dependencies import get_current_user
from backend.models import Purchase, Sale, Stock, Product, Warehouse
from backend.scope_guard import get_user_scope, warehouse_within_scope

router = APIRouter(prefix="/scoped-exports", tags=["Scoped Exports"])


def _allowed_warehouse_ids(db: Session, current_user):
    scope = get_user_scope(db, current_user.id)
    if not scope:
        return None
    ids = []
    for w in db.query(Warehouse).order_by(Warehouse.id.asc()).all():
        if warehouse_within_scope(scope, w):
            ids.append(w.id)
    return ids


@router.get("/sales.xlsx")
def export_sales_scoped(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    warehouse_ids = _allowed_warehouse_ids(db, current_user)
    q = db.query(Sale)
    if warehouse_ids is not None:
        if not warehouse_ids:
            rows = []
        else:
            rows = q.filter(Sale.warehouse_id.in_(warehouse_ids)).order_by(Sale.id.desc()).all()
    else:
        rows = q.order_by(Sale.id.desc()).all()

    data = [{
        "id": r.id,
        "customer_id": r.customer_id,
        "warehouse_id": r.warehouse_id,
        "total_amount": r.total_amount,
        "paid_amount": r.paid_amount,
        "payment_status": r.payment_status,
        "created_at": r.created_at.isoformat() if r.created_at else None,
    } for r in rows]
    df = pd.DataFrame(data)
    output = BytesIO()
    df.to_excel(output, index=False)
    output.seek(0)
    return StreamingResponse(
        output,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": "attachment; filename=scoped_sales.xlsx"},
    )


@router.get("/purchases.xlsx")
def export_purchases_scoped(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    warehouse_ids = _allowed_warehouse_ids(db, current_user)
    q = db.query(Purchase)
    if warehouse_ids is not None:
        if not warehouse_ids:
            rows = []
        else:
            rows = q.filter(Purchase.warehouse_id.in_(warehouse_ids)).order_by(Purchase.id.desc()).all()
    else:
        rows = q.order_by(Purchase.id.desc()).all()

    data = [{
        "id": r.id,
        "supplier_id": r.supplier_id,
        "warehouse_id": r.warehouse_id,
        "total_amount": r.total_amount,
        "paid_amount": r.paid_amount,
        "payment_status": r.payment_status,
        "created_at": r.created_at.isoformat() if r.created_at else None,
    } for r in rows]
    df = pd.DataFrame(data)
    output = BytesIO()
    df.to_excel(output, index=False)
    output.seek(0)
    return StreamingResponse(
        output,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": "attachment; filename=scoped_purchases.xlsx"},
    )


@router.get("/stock.xlsx")
def export_stock_scoped(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    warehouse_ids = _allowed_warehouse_ids(db, current_user)
    q = db.query(Stock, Product, Warehouse).join(Product, Product.id == Stock.product_id).join(Warehouse, Warehouse.id == Stock.warehouse_id)
    if warehouse_ids is not None:
        if not warehouse_ids:
            rows = []
        else:
            rows = q.filter(Stock.warehouse_id.in_(warehouse_ids)).all()
    else:
        rows = q.all()

    data = [{
        "product_id": s.product_id,
        "part_number": p.part_number,
        "product_name": p.name,
        "warehouse_id": s.warehouse_id,
        "warehouse_name": w.name,
        "company_id": getattr(w, "company_id", None),
        "branch_id": getattr(w, "branch_id", None),
        "quantity": s.quantity,
    } for s, p, w in rows]
    df = pd.DataFrame(data)
    output = BytesIO()
    df.to_excel(output, index=False)
    output.seek(0)
    return StreamingResponse(
        output,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": "attachment; filename=scoped_stock.xlsx"},
    )
