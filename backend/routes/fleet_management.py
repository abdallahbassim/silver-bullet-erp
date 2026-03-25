from datetime import datetime, timedelta
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from backend.audit import log_action
from backend.database import get_db
from backend.dependencies import get_current_user
from backend.models import Branch, Company, FleetFuelLog, FleetVehicle
from backend.schemas import FleetFuelLogCreate, FleetVehicleCreate, FleetVehicleUpdate

router = APIRouter(prefix="/fleet-management", tags=["Fleet Management"])


@router.get("/vehicles")
def list_vehicles(
    status: str | None = None,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    q = db.query(FleetVehicle)
    if status:
        q = q.filter(FleetVehicle.status == status)
    rows = q.order_by(FleetVehicle.id.desc()).all()
    return [
        {
            "id": r.id,
            "vehicle_code": r.vehicle_code,
            "plate_number": r.plate_number,
            "model_name": r.model_name,
            "vehicle_type": r.vehicle_type,
            "company_id": r.company_id,
            "branch_id": r.branch_id,
            "assigned_driver": r.assigned_driver,
            "status": r.status,
            "odometer_km": float(r.odometer_km or 0),
            "insurance_expiry": r.insurance_expiry.isoformat() if r.insurance_expiry else None,
            "license_expiry": r.license_expiry.isoformat() if r.license_expiry else None,
            "notes": r.notes,
            "created_at": r.created_at.isoformat() if r.created_at else None,
        }
        for r in rows
    ]


@router.post("/vehicles")
def create_vehicle(
    data: FleetVehicleCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    if db.query(FleetVehicle).filter(FleetVehicle.vehicle_code == data.vehicle_code).first():
        raise HTTPException(status_code=400, detail="vehicle_code already exists")
    if db.query(FleetVehicle).filter(FleetVehicle.plate_number == data.plate_number).first():
        raise HTTPException(status_code=400, detail="plate_number already exists")
    if data.company_id and not db.query(Company).filter(Company.id == data.company_id).first():
        raise HTTPException(status_code=404, detail="Company not found")
    if data.branch_id and not db.query(Branch).filter(Branch.id == data.branch_id).first():
        raise HTTPException(status_code=404, detail="Branch not found")

    row = FleetVehicle(**data.model_dump(), status="active")
    db.add(row)
    db.commit()
    db.refresh(row)
    log_action(db, getattr(current_user, "username", None), "create", "fleet_vehicle", row.id, row.vehicle_code)
    db.commit()
    return {"message": "Vehicle created", "id": row.id}


@router.post("/vehicles/{vehicle_id}/update")
def update_vehicle(
    vehicle_id: int,
    data: FleetVehicleUpdate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    row = db.query(FleetVehicle).filter(FleetVehicle.id == vehicle_id).first()
    if not row:
        raise HTTPException(status_code=404, detail="Vehicle not found")
    payload = data.model_dump(exclude_unset=True)
    for key, value in payload.items():
        setattr(row, key, value)
    db.commit()
    log_action(db, getattr(current_user, "username", None), "update", "fleet_vehicle", row.id, row.status)
    db.commit()
    return {"message": "Vehicle updated", "id": row.id}


@router.get("/fuel-logs")
def list_fuel_logs(
    vehicle_id: int | None = None,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    q = db.query(FleetFuelLog)
    if vehicle_id is not None:
        q = q.filter(FleetFuelLog.vehicle_id == vehicle_id)
    rows = q.order_by(FleetFuelLog.id.desc()).all()
    return [
        {
            "id": r.id,
            "vehicle_id": r.vehicle_id,
            "log_date": r.log_date.isoformat() if r.log_date else None,
            "liters": float(r.liters or 0),
            "total_cost": float(r.total_cost or 0),
            "odometer_km": float(r.odometer_km or 0),
            "notes": r.notes,
            "created_at": r.created_at.isoformat() if r.created_at else None,
        }
        for r in rows
    ]


@router.post("/fuel-logs")
def create_fuel_log(
    data: FleetFuelLogCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    vehicle = db.query(FleetVehicle).filter(FleetVehicle.id == data.vehicle_id).first()
    if not vehicle:
        raise HTTPException(status_code=404, detail="Vehicle not found")
    if float(data.liters or 0) <= 0:
        raise HTTPException(status_code=400, detail="liters must be greater than 0")

    row = FleetFuelLog(**data.model_dump())
    db.add(row)
    if float(data.odometer_km or 0) > float(vehicle.odometer_km or 0):
        vehicle.odometer_km = float(data.odometer_km)
    db.commit()
    db.refresh(row)
    log_action(db, getattr(current_user, "username", None), "create", "fleet_fuel_log", row.id, str(row.vehicle_id))
    db.commit()
    return {"message": "Fuel log created", "id": row.id}


@router.get("/alerts")
def fleet_alerts(
    within_days: int = 30,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    now = datetime.utcnow()
    limit = now + timedelta(days=int(within_days or 30))
    rows = db.query(FleetVehicle).all()
    alerts = []
    for r in rows:
        if r.insurance_expiry and now <= r.insurance_expiry <= limit:
            alerts.append({
                "vehicle_id": r.id,
                "vehicle_code": r.vehicle_code,
                "alert_type": "insurance_expiry",
                "due_date": r.insurance_expiry.isoformat(),
            })
        if r.license_expiry and now <= r.license_expiry <= limit:
            alerts.append({
                "vehicle_id": r.id,
                "vehicle_code": r.vehicle_code,
                "alert_type": "license_expiry",
                "due_date": r.license_expiry.isoformat(),
            })
    return alerts


@router.get("/summary")
def fleet_summary(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    vehicles = db.query(FleetVehicle).all()
    logs = db.query(FleetFuelLog).all()
    return {
        "vehicles_count": len(vehicles),
        "active_count": sum(1 for v in vehicles if v.status == "active"),
        "maintenance_count": sum(1 for v in vehicles if v.status == "maintenance"),
        "inactive_count": sum(1 for v in vehicles if v.status == "inactive"),
        "total_fuel_liters": sum(float(l.liters or 0) for l in logs),
        "total_fuel_cost": sum(float(l.total_cost or 0) for l in logs),
    }
