from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from backend.database import get_db
from backend.dependencies import get_current_user
from backend.models import DashboardLayout
from backend.schemas import DashboardLayoutCreate, DashboardLayoutUpdate

router = APIRouter(prefix="/dashboard-designer", tags=["Dashboard Designer"])


def _default_widgets():
    return [
        {"key": "sales_total", "title": "Sales Total", "size": "small"},
        {"key": "stock_alerts", "title": "Low Stock", "size": "small"},
        {"key": "recent_sales", "title": "Recent Sales", "size": "large"},
        {"key": "pending_approvals", "title": "Pending Approvals", "size": "small"},
    ]


@router.get("/available-widgets")
def available_widgets(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    return {
        "widgets": [
            {"key": "sales_total", "title": "Sales Total", "group": "sales"},
            {"key": "purchase_total", "title": "Purchase Total", "group": "purchases"},
            {"key": "stock_alerts", "title": "Low Stock Alerts", "group": "stock"},
            {"key": "recent_sales", "title": "Recent Sales", "group": "sales"},
            {"key": "pending_approvals", "title": "Pending Approvals", "group": "workflow"},
            {"key": "receivables", "title": "Receivables", "group": "finance"},
            {"key": "cash_balance", "title": "Cash Balance", "group": "finance"},
            {"key": "branch_kpis", "title": "Branch KPIs", "group": "management"},
        ]
    }


@router.get("/layouts")
def list_layouts(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    rows = (
        db.query(DashboardLayout)
        .filter(DashboardLayout.user_id == getattr(current_user, "id", None))
        .order_by(DashboardLayout.id.desc())
        .all()
    )
    if not rows:
        default = DashboardLayout(
            user_id=getattr(current_user, "id", None),
            name="Default Dashboard",
            widgets_json=_default_widgets(),
            is_default=True,
        )
        db.add(default)
        db.commit()
        db.refresh(default)
        rows = [default]

    return [
        {
            "id": r.id,
            "user_id": r.user_id,
            "name": r.name,
            "widgets_json": r.widgets_json,
            "is_default": r.is_default,
            "created_at": r.created_at.isoformat() if r.created_at else None,
        }
        for r in rows
    ]


@router.post("/layouts")
def create_layout(
    data: DashboardLayoutCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    if data.is_default:
        db.query(DashboardLayout).filter(DashboardLayout.user_id == getattr(current_user, "id", None)).update({"is_default": False})
    row = DashboardLayout(
        user_id=getattr(current_user, "id", None),
        name=data.name,
        widgets_json=data.widgets_json or [],
        is_default=bool(data.is_default),
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    return {"message": "Dashboard layout created", "id": row.id}


@router.post("/layouts/{layout_id}/update")
def update_layout(
    layout_id: int,
    data: DashboardLayoutUpdate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    row = (
        db.query(DashboardLayout)
        .filter(DashboardLayout.id == layout_id, DashboardLayout.user_id == getattr(current_user, "id", None))
        .first()
    )
    if not row:
        raise HTTPException(status_code=404, detail="Dashboard layout not found")

    payload = data.model_dump(exclude_unset=True)
    if payload.get("is_default") is True:
        db.query(DashboardLayout).filter(DashboardLayout.user_id == getattr(current_user, "id", None)).update({"is_default": False})

    for key, value in payload.items():
        setattr(row, key, value)

    db.commit()
    return {"message": "Dashboard layout updated", "id": row.id}


@router.get("/default")
def get_default_layout(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    row = (
        db.query(DashboardLayout)
        .filter(DashboardLayout.user_id == getattr(current_user, "id", None), DashboardLayout.is_default == True)
        .order_by(DashboardLayout.id.desc())
        .first()
    )
    if not row:
        return {"layout": None}
    return {
        "layout": {
            "id": row.id,
            "name": row.name,
            "widgets_json": row.widgets_json,
            "is_default": row.is_default,
        }
    }
