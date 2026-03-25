from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from backend.database import get_db
from backend.dependencies import get_current_user
from backend.models import Branch, Purchase, Sale, Stock, Warehouse

router = APIRouter(prefix="/branch-performance", tags=["Branch Performance"])


@router.get("/summary")
def branch_summary(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    branches = db.query(Branch).order_by(Branch.name.asc()).all()
    warehouses = db.query(Warehouse).all()

    wh_by_branch = {}
    for wh in warehouses:
        bid = getattr(wh, "branch_id", None)
        wh_by_branch.setdefault(bid, []).append(wh.id)

    sales = db.query(Sale).all()
    purchases = db.query(Purchase).all()
    stock_rows = db.query(Stock).all()

    rows = []
    for branch in branches:
        wh_ids = set(wh_by_branch.get(branch.id, []))
        sales_total = sum(float(s.total_amount or 0) for s in sales if getattr(s, "warehouse_id", None) in wh_ids)
        purchase_total = sum(float(p.total_amount or 0) for p in purchases if getattr(p, "warehouse_id", None) in wh_ids)
        stock_qty = sum(int(st.quantity or 0) for st in stock_rows if getattr(st, "warehouse_id", None) in wh_ids)
        profit_estimate = sales_total - purchase_total
        rows.append({
            "branch_id": branch.id,
            "branch_name": branch.name,
            "company_id": getattr(branch, "company_id", None),
            "warehouses_count": len(wh_ids),
            "sales_total": sales_total,
            "purchase_total": purchase_total,
            "stock_quantity": stock_qty,
            "profit_estimate": profit_estimate,
        })

    top_sales_branch = max(rows, key=lambda x: x["sales_total"], default=None)
    top_profit_branch = max(rows, key=lambda x: x["profit_estimate"], default=None)

    return {
        "rows": rows,
        "top_sales_branch": top_sales_branch,
        "top_profit_branch": top_profit_branch,
    }


@router.get("/comparison")
def branch_comparison(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    summary = branch_summary(db, current_user)
    rows = summary["rows"]
    ranked_sales = sorted(rows, key=lambda x: x["sales_total"], reverse=True)
    ranked_profit = sorted(rows, key=lambda x: x["profit_estimate"], reverse=True)
    ranked_stock = sorted(rows, key=lambda x: x["stock_quantity"], reverse=True)

    return {
        "sales_ranking": ranked_sales,
        "profit_ranking": ranked_profit,
        "stock_ranking": ranked_stock,
    }
