from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from backend.audit import log_action
from backend.database import get_db
from backend.dependencies import get_current_user
from backend.models import AssetDepreciationEntry, Branch, Company, FixedAsset
from backend.schemas import FixedAssetCreate, FixedAssetUpdate

router = APIRouter(prefix="/fixed-assets", tags=["Fixed Assets"])


def _calc_monthly(asset: FixedAsset):
    base = max(float(asset.purchase_cost or 0) - float(asset.salvage_value or 0), 0)
    months = max(int(asset.useful_life_months or 1), 1)
    return round(base / months, 2)


@router.get("/")
def list_assets(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    rows = db.query(FixedAsset).order_by(FixedAsset.id.desc()).all()
    return [
        {
            "id": r.id,
            "name": r.name,
            "asset_code": r.asset_code,
            "company_id": r.company_id,
            "branch_id": r.branch_id,
            "purchase_date": r.purchase_date.isoformat() if r.purchase_date else None,
            "purchase_cost": float(r.purchase_cost or 0),
            "salvage_value": float(r.salvage_value or 0),
            "useful_life_months": int(r.useful_life_months or 0),
            "depreciation_method": r.depreciation_method,
            "status": r.status,
            "notes": r.notes,
            "monthly_depreciation": _calc_monthly(r),
            "created_at": r.created_at.isoformat() if r.created_at else None,
        }
        for r in rows
    ]


@router.post("/")
def create_asset(
    data: FixedAssetCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    if db.query(FixedAsset).filter(FixedAsset.asset_code == data.asset_code).first():
        raise HTTPException(status_code=400, detail="asset_code already exists")
    if data.company_id and not db.query(Company).filter(Company.id == data.company_id).first():
        raise HTTPException(status_code=404, detail="Company not found")
    if data.branch_id and not db.query(Branch).filter(Branch.id == data.branch_id).first():
        raise HTTPException(status_code=404, detail="Branch not found")
    if float(data.purchase_cost or 0) <= 0:
        raise HTTPException(status_code=400, detail="purchase_cost must be greater than 0")

    row = FixedAsset(**data.model_dump(), status="active")
    db.add(row)
    db.commit()
    db.refresh(row)
    log_action(db, getattr(current_user, "username", None), "create", "fixed_asset", row.id, row.asset_code)
    db.commit()
    return {"message": "Fixed asset created", "id": row.id}


@router.post("/{asset_id}/update")
def update_asset(
    asset_id: int,
    data: FixedAssetUpdate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    row = db.query(FixedAsset).filter(FixedAsset.id == asset_id).first()
    if not row:
        raise HTTPException(status_code=404, detail="Fixed asset not found")
    payload = data.model_dump(exclude_unset=True)
    for key, value in payload.items():
        setattr(row, key, value)
    db.commit()
    log_action(db, getattr(current_user, "username", None), "update", "fixed_asset", row.id, row.status)
    db.commit()
    return {"message": "Fixed asset updated", "id": row.id}


@router.get("/depreciation")
def list_depreciation_entries(
    asset_id: int | None = None,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    q = db.query(AssetDepreciationEntry)
    if asset_id is not None:
        q = q.filter(AssetDepreciationEntry.fixed_asset_id == asset_id)
    rows = q.order_by(AssetDepreciationEntry.id.desc()).all()
    return [
        {
            "id": r.id,
            "fixed_asset_id": r.fixed_asset_id,
            "period_label": r.period_label,
            "depreciation_amount": float(r.depreciation_amount or 0),
            "accumulated_depreciation": float(r.accumulated_depreciation or 0),
            "book_value": float(r.book_value or 0),
            "created_at": r.created_at.isoformat() if r.created_at else None,
        }
        for r in rows
    ]


@router.post("/{asset_id}/run-depreciation")
def run_depreciation(
    asset_id: int,
    payload: dict | None = None,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    asset = db.query(FixedAsset).filter(FixedAsset.id == asset_id).first()
    if not asset:
        raise HTTPException(status_code=404, detail="Fixed asset not found")
    if asset.status != "active":
        raise HTTPException(status_code=400, detail="Only active assets can be depreciated")

    period_label = (payload or {}).get("period_label") or datetime.utcnow().strftime("%Y-%m")
    existing = db.query(AssetDepreciationEntry).filter(
        AssetDepreciationEntry.fixed_asset_id == asset.id,
        AssetDepreciationEntry.period_label == period_label
    ).first()
    if existing:
        raise HTTPException(status_code=400, detail="Depreciation already posted for this period")

    prev_entries = db.query(AssetDepreciationEntry).filter(
        AssetDepreciationEntry.fixed_asset_id == asset.id
    ).order_by(AssetDepreciationEntry.id.asc()).all()

    monthly = _calc_monthly(asset)
    accumulated = sum(float(x.depreciation_amount or 0) for x in prev_entries) + monthly
    max_dep = max(float(asset.purchase_cost or 0) - float(asset.salvage_value or 0), 0)
    if accumulated > max_dep:
        monthly = max(round(max_dep - sum(float(x.depreciation_amount or 0) for x in prev_entries), 2), 0)
        accumulated = sum(float(x.depreciation_amount or 0) for x in prev_entries) + monthly

    book_value = max(round(float(asset.purchase_cost or 0) - accumulated, 2), float(asset.salvage_value or 0))

    entry = AssetDepreciationEntry(
        fixed_asset_id=asset.id,
        period_label=period_label,
        depreciation_amount=monthly,
        accumulated_depreciation=accumulated,
        book_value=book_value,
    )
    db.add(entry)
    db.commit()
    db.refresh(entry)
    log_action(db, getattr(current_user, "username", None), "depreciate", "fixed_asset", asset.id, period_label)
    db.commit()
    return {"message": "Depreciation posted", "id": entry.id, "book_value": book_value}


@router.get("/summary")
def asset_summary(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    assets = db.query(FixedAsset).all()
    dep = db.query(AssetDepreciationEntry).all()
    return {
        "assets_count": len(assets),
        "active_assets": sum(1 for a in assets if a.status == "active"),
        "disposed_assets": sum(1 for a in assets if a.status == "disposed"),
        "purchase_cost_total": sum(float(a.purchase_cost or 0) for a in assets),
        "accumulated_depreciation_total": sum(float(d.depreciation_amount or 0) for d in dep),
        "book_value_total": sum(
            max(float(a.purchase_cost or 0) - sum(float(d.depreciation_amount or 0) for d in dep if d.fixed_asset_id == a.id), float(a.salvage_value or 0))
            for a in assets
        ),
    }
