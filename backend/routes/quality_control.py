from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from backend.audit import log_action
from backend.database import get_db
from backend.dependencies import get_current_user
from backend.models import (
    Customer,
    Product,
    QualityInspection,
    QualityNonConformance,
    Supplier,
    Warehouse,
)
from backend.schemas import (
    QualityInspectionCreate,
    QualityInspectionUpdate,
    QualityNonConformanceCreate,
    QualityNonConformanceUpdate,
)

router = APIRouter(prefix="/quality-control", tags=["Quality Control"])


@router.get("/inspections")
def list_inspections(
    result_status: str | None = None,
    inspection_type: str | None = None,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    q = db.query(QualityInspection)
    if result_status:
        q = q.filter(QualityInspection.result_status == result_status)
    if inspection_type:
        q = q.filter(QualityInspection.inspection_type == inspection_type)
    rows = q.order_by(QualityInspection.id.desc()).all()
    return [
        {
            "id": r.id,
            "inspection_code": r.inspection_code,
            "inspection_type": r.inspection_type,
            "product_id": r.product_id,
            "warehouse_id": r.warehouse_id,
            "supplier_id": r.supplier_id,
            "customer_id": r.customer_id,
            "quantity_checked": float(r.quantity_checked or 0),
            "quantity_passed": float(r.quantity_passed or 0),
            "quantity_failed": float(r.quantity_failed or 0),
            "inspector_name": r.inspector_name,
            "result_status": r.result_status,
            "notes": r.notes,
            "created_at": r.created_at.isoformat() if r.created_at else None,
        }
        for r in rows
    ]


@router.post("/inspections")
def create_inspection(
    data: QualityInspectionCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    if db.query(QualityInspection).filter(QualityInspection.inspection_code == data.inspection_code).first():
        raise HTTPException(status_code=400, detail="inspection_code already exists")
    if data.product_id and not db.query(Product).filter(Product.id == data.product_id).first():
        raise HTTPException(status_code=404, detail="Product not found")
    if data.warehouse_id and not db.query(Warehouse).filter(Warehouse.id == data.warehouse_id).first():
        raise HTTPException(status_code=404, detail="Warehouse not found")
    if data.supplier_id and not db.query(Supplier).filter(Supplier.id == data.supplier_id).first():
        raise HTTPException(status_code=404, detail="Supplier not found")
    if data.customer_id and not db.query(Customer).filter(Customer.id == data.customer_id).first():
        raise HTTPException(status_code=404, detail="Customer not found")

    status = "pending"
    checked = float(data.quantity_checked or 0)
    passed = float(data.quantity_passed or 0)
    failed = float(data.quantity_failed or 0)
    if checked > 0:
        if passed == checked:
            status = "passed"
        elif failed == checked:
            status = "failed"
        elif passed > 0 and failed > 0:
            status = "partial"

    row = QualityInspection(
        **data.model_dump(),
        result_status=status,
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    log_action(db, getattr(current_user, "username", None), "create", "quality_inspection", row.id, row.inspection_code)
    db.commit()
    return {"message": "Inspection created", "id": row.id}


@router.post("/inspections/{inspection_id}/update")
def update_inspection(
    inspection_id: int,
    data: QualityInspectionUpdate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    row = db.query(QualityInspection).filter(QualityInspection.id == inspection_id).first()
    if not row:
        raise HTTPException(status_code=404, detail="Inspection not found")

    payload = data.model_dump(exclude_unset=True)
    for key, value in payload.items():
        setattr(row, key, value)

    checked = float(row.quantity_checked or 0)
    passed = float(row.quantity_passed or 0)
    failed = float(row.quantity_failed or 0)
    if checked > 0 and "result_status" not in payload:
        if passed == checked:
            row.result_status = "passed"
        elif failed == checked:
            row.result_status = "failed"
        elif passed > 0 and failed > 0:
            row.result_status = "partial"

    db.commit()
    log_action(db, getattr(current_user, "username", None), "update", "quality_inspection", row.id, row.result_status)
    db.commit()
    return {"message": "Inspection updated", "id": row.id}


@router.get("/non-conformances")
def list_non_conformances(
    status: str | None = None,
    inspection_id: int | None = None,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    q = db.query(QualityNonConformance)
    if status:
        q = q.filter(QualityNonConformance.status == status)
    if inspection_id is not None:
        q = q.filter(QualityNonConformance.inspection_id == inspection_id)
    rows = q.order_by(QualityNonConformance.id.desc()).all()
    return [
        {
            "id": r.id,
            "inspection_id": r.inspection_id,
            "issue_title": r.issue_title,
            "severity": r.severity,
            "action_required": r.action_required,
            "status": r.status,
            "notes": r.notes,
            "created_at": r.created_at.isoformat() if r.created_at else None,
        }
        for r in rows
    ]


@router.post("/non-conformances")
def create_non_conformance(
    data: QualityNonConformanceCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    if not db.query(QualityInspection).filter(QualityInspection.id == data.inspection_id).first():
        raise HTTPException(status_code=404, detail="Inspection not found")
    row = QualityNonConformance(**data.model_dump())
    db.add(row)
    db.commit()
    db.refresh(row)
    log_action(db, getattr(current_user, "username", None), "create", "quality_non_conformance", row.id, row.severity)
    db.commit()
    return {"message": "Non-conformance created", "id": row.id}


@router.post("/non-conformances/{nc_id}/update")
def update_non_conformance(
    nc_id: int,
    data: QualityNonConformanceUpdate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    row = db.query(QualityNonConformance).filter(QualityNonConformance.id == nc_id).first()
    if not row:
        raise HTTPException(status_code=404, detail="Non-conformance not found")
    payload = data.model_dump(exclude_unset=True)
    for key, value in payload.items():
        setattr(row, key, value)
    db.commit()
    log_action(db, getattr(current_user, "username", None), "update", "quality_non_conformance", row.id, row.status)
    db.commit()
    return {"message": "Non-conformance updated", "id": row.id}


@router.get("/summary")
def quality_summary(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    inspections = db.query(QualityInspection).all()
    ncs = db.query(QualityNonConformance).all()
    return {
        "inspections_count": len(inspections),
        "passed_count": sum(1 for x in inspections if x.result_status == "passed"),
        "failed_count": sum(1 for x in inspections if x.result_status == "failed"),
        "partial_count": sum(1 for x in inspections if x.result_status == "partial"),
        "pending_count": sum(1 for x in inspections if x.result_status == "pending"),
        "non_conformance_count": len(ncs),
        "open_nc_count": sum(1 for x in ncs if x.status == "open"),
        "critical_nc_count": sum(1 for x in ncs if x.severity == "critical"),
    }
