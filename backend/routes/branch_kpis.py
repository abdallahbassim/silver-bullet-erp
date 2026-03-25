from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from backend.database import get_db
from backend.dependencies import get_current_user
from backend.models import Branch, Purchase, Sale, Stock, Warehouse, TransferRequest

router = APIRouter(prefix="/branch-kpis", tags=["Branch KPIs"])


def _calc_branch_rows(db: Session):
    branches = db.query(Branch).order_by(Branch.name.asc()).all()
    warehouses = db.query(Warehouse).all()
    sales = db.query(Sale).all()
    purchases = db.query(Purchase).all()
    stock_rows = db.query(Stock).all()
    transfers = db.query(TransferRequest).all()

    wh_by_branch = {}
    for wh in warehouses:
        wh_by_branch.setdefault(getattr(wh, "branch_id", None), []).append(wh.id)

    rows = []
    for branch in branches:
        wh_ids = set(wh_by_branch.get(branch.id, []))
        sales_total = sum(float(x.total_amount or 0) for x in sales if getattr(x, "warehouse_id", None) in wh_ids)
        purchase_total = sum(float(x.total_amount or 0) for x in purchases if getattr(x, "warehouse_id", None) in wh_ids)
        stock_qty = sum(int(x.quantity or 0) for x in stock_rows if getattr(x, "warehouse_id", None) in wh_ids)
        approved_transfers = sum(1 for x in transfers if getattr(x, "status", None) == "approved" and (
            getattr(x, "from_branch_id", None) == branch.id or getattr(x, "to_branch_id", None) == branch.id
        ))
        rows.append({
            "branch_id": branch.id,
            "branch_name": branch.name,
            "company_id": getattr(branch, "company_id", None),
            "warehouses_count": len(wh_ids),
            "sales_total": sales_total,
            "purchase_total": purchase_total,
            "stock_quantity": stock_qty,
            "profit_estimate": sales_total - purchase_total,
            "approved_transfers": approved_transfers,
            "stock_per_warehouse": round(stock_qty / len(wh_ids), 2) if wh_ids else 0,
        })
    return rows


@router.get("/summary")
def kpi_summary(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    rows = _calc_branch_rows(db)
    return {
        "rows": rows,
        "highest_sales": max(rows, key=lambda x: x["sales_total"], default=None),
        "highest_profit": max(rows, key=lambda x: x["profit_estimate"], default=None),
        "highest_stock": max(rows, key=lambda x: x["stock_quantity"], default=None),
        "most_transfers": max(rows, key=lambda x: x["approved_transfers"], default=None),
    }


@router.get("/matrix")
def branch_matrix(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    rows = _calc_branch_rows(db)
    return {
        "sales_rank": sorted(rows, key=lambda x: x["sales_total"], reverse=True),
        "profit_rank": sorted(rows, key=lambda x: x["profit_estimate"], reverse=True),
        "stock_rank": sorted(rows, key=lambda x: x["stock_quantity"], reverse=True),
        "transfer_rank": sorted(rows, key=lambda x: x["approved_transfers"], reverse=True),
    }
