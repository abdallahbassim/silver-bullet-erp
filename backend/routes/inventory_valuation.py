from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from backend.audit import log_action
from backend.database import get_db
from backend.dependencies import get_current_user
from backend.models import InventoryValuationItem, InventoryValuationSnapshot, Product
from backend.schemas import InventoryValuationSnapshotCreate

router = APIRouter(prefix="/inventory-valuation", tags=["Inventory Valuation"])


def _age_bucket_from_text(created_at):
    if not created_at:
        return "unknown"
    try:
        age_days = (datetime.utcnow() - created_at).days
    except Exception:
        return "unknown"
    if age_days <= 30:
        return "0-30"
    if age_days <= 90:
        return "31-90"
    if age_days <= 180:
        return "91-180"
    return "181+"


@router.get("/snapshots")
def list_snapshots(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    snaps = db.query(InventoryValuationSnapshot).order_by(InventoryValuationSnapshot.id.desc()).all()
    items = db.query(InventoryValuationItem).all()
    by_snap = {}
    for item in items:
        by_snap.setdefault(item.snapshot_id, []).append(item)

    return [
        {
            "id": s.id,
            "snapshot_code": s.snapshot_code,
            "valuation_method": s.valuation_method,
            "notes": s.notes,
            "created_at": s.created_at.isoformat() if s.created_at else None,
            "items_count": len(by_snap.get(s.id, [])),
            "total_value": round(sum(float(i.total_value or 0) for i in by_snap.get(s.id, [])), 2),
        }
        for s in snaps
    ]


@router.get("/snapshot-items")
def list_snapshot_items(
    snapshot_id: int | None = None,
    age_bucket: str | None = None,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    q = db.query(InventoryValuationItem)
    if snapshot_id is not None:
        q = q.filter(InventoryValuationItem.snapshot_id == snapshot_id)
    if age_bucket:
        q = q.filter(InventoryValuationItem.age_bucket == age_bucket)
    rows = q.order_by(InventoryValuationItem.id.desc()).all()
    return [
        {
            "id": r.id,
            "snapshot_id": r.snapshot_id,
            "product_id": r.product_id,
            "quantity": float(r.quantity or 0),
            "unit_cost": float(r.unit_cost or 0),
            "total_value": float(r.total_value or 0),
            "age_bucket": r.age_bucket,
            "notes": r.notes,
        }
        for r in rows
    ]


@router.post("/snapshot")
def create_snapshot(
    data: InventoryValuationSnapshotCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    if db.query(InventoryValuationSnapshot).filter(InventoryValuationSnapshot.snapshot_code == data.snapshot_code).first():
        raise HTTPException(status_code=400, detail="snapshot_code already exists")

    snap = InventoryValuationSnapshot(
        snapshot_code=data.snapshot_code,
        valuation_method=data.valuation_method,
        notes=data.notes,
    )
    db.add(snap)
    db.flush()

    products = db.query(Product).all()
    for p in products:
        qty = float(getattr(p, "quantity", 0) or 0)
        # prefer purchase price as base moving average placeholder when no stock layers exist
        unit_cost = float(getattr(p, "purchase_price", 0) or 0)
        total_value = round(qty * unit_cost, 2)
        db.add(InventoryValuationItem(
            snapshot_id=snap.id,
            product_id=p.id,
            quantity=qty,
            unit_cost=unit_cost,
            total_value=total_value,
            age_bucket=_age_bucket_from_text(getattr(p, "created_at", None)),
            notes=None,
        ))

    db.commit()
    db.refresh(snap)
    log_action(db, getattr(current_user, "username", None), "create", "inventory_valuation_snapshot", snap.id, snap.snapshot_code)
    db.commit()
    return {"message": "Inventory valuation snapshot created", "id": snap.id}


@router.get("/summary")
def valuation_summary(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    snaps = db.query(InventoryValuationSnapshot).all()
    items = db.query(InventoryValuationItem).all()
    return {
        "snapshots_count": len(snaps),
        "items_count": len(items),
        "inventory_value_total": round(sum(float(i.total_value or 0) for i in items), 2),
        "bucket_0_30": sum(1 for i in items if i.age_bucket == "0-30"),
        "bucket_31_90": sum(1 for i in items if i.age_bucket == "31-90"),
        "bucket_91_180": sum(1 for i in items if i.age_bucket == "91-180"),
        "bucket_181_plus": sum(1 for i in items if i.age_bucket == "181+"),
    }
