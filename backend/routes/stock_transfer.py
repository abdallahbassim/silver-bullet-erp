from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from backend.audit import log_action
from backend.database import get_db
from backend.dependencies import get_current_user
from backend.models import Branch, Product, Stock, StockMovement, TransferRequest, UserScope, Warehouse
from backend.schemas import StockTransfer, TransferRequestCreate, TransferRequestResponse, TransferRequestStatusUpdate

router = APIRouter(prefix="/stock-transfer", tags=["Stock Transfer"])


def _role_name(user):
    role = getattr(user, "role", None)
    if isinstance(role, str):
        return role
    return getattr(role, "name", None) or getattr(user, "role_name", None) or ""


def _scope_for_user(db: Session, user_id: int):
    return db.query(UserScope).filter(UserScope.user_id == user_id).first()


def _can_approve_transfer(user, db: Session):
    scope = _scope_for_user(db, user.id)
    if scope:
        return bool(scope.can_approve_transfers)
    return _role_name(user) in {"Admin", "Manager", "Inventory", "Warehouse"}


def _within_scope(scope, warehouse):
    if not scope:
        return True
    if scope.warehouse_id and scope.warehouse_id != warehouse.id:
        return False
    if scope.branch_id and scope.branch_id != getattr(warehouse, "branch_id", None):
        return False
    if scope.company_id and scope.company_id != getattr(warehouse, "company_id", None):
        return False
    return True


def _execute_transfer(db: Session, product_id: int, from_warehouse: int, to_warehouse: int, quantity: int):
    if quantity <= 0:
        raise HTTPException(status_code=400, detail="Quantity must be greater than 0")
    if from_warehouse == to_warehouse:
        raise HTTPException(status_code=400, detail="Source and target warehouses must be different")

    product = db.query(Product).filter(Product.id == product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")

    source_wh = db.query(Warehouse).filter(Warehouse.id == from_warehouse).first()
    target_wh = db.query(Warehouse).filter(Warehouse.id == to_warehouse).first()
    if not source_wh or not target_wh:
        raise HTTPException(status_code=404, detail="Warehouse not found")

    source = db.query(Stock).filter_by(product_id=product_id, warehouse_id=from_warehouse).first()
    if not source or source.quantity < quantity:
        raise HTTPException(status_code=400, detail="Not enough stock in source warehouse")

    target = db.query(Stock).filter_by(product_id=product_id, warehouse_id=to_warehouse).first()

    source.quantity -= quantity
    if target:
        target.quantity += quantity
    else:
        target = Stock(product_id=product_id, warehouse_id=to_warehouse, quantity=quantity)
        db.add(target)
        db.flush()

    same_branch = getattr(source_wh, "branch_id", None) == getattr(target_wh, "branch_id", None)

    db.add(StockMovement(
        product_id=product_id,
        warehouse_id=from_warehouse,
        movement_type="warehouse_transfer_out" if same_branch else "branch_transfer_out",
        quantity=-quantity,
        reference_type="stock_transfer",
        note=f"Transfer to warehouse {to_warehouse}",
    ))
    db.add(StockMovement(
        product_id=product_id,
        warehouse_id=to_warehouse,
        movement_type="warehouse_transfer_in" if same_branch else "branch_transfer_in",
        quantity=quantity,
        reference_type="stock_transfer",
        note=f"Transfer from warehouse {from_warehouse}",
    ))

    return {
        "product_id": product_id,
        "quantity": quantity,
        "from_warehouse": from_warehouse,
        "to_warehouse": to_warehouse,
        "from_branch_id": getattr(source_wh, "branch_id", None),
        "to_branch_id": getattr(target_wh, "branch_id", None),
    }


@router.get("/warehouses")
def list_transfer_warehouses(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    warehouses = db.query(Warehouse).order_by(Warehouse.name.asc()).all()
    branches = {b.id: b for b in db.query(Branch).all()}
    return [
        {
            "id": w.id,
            "name": w.name,
            "location": w.location,
            "company_id": getattr(w, "company_id", None),
            "branch_id": getattr(w, "branch_id", None),
            "branch_name": branches.get(getattr(w, "branch_id", None)).name if getattr(w, "branch_id", None) in branches else None,
        }
        for w in warehouses
    ]


@router.post("/move")
def move_stock_between_warehouses_and_branches(
    data: StockTransfer,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    result = _execute_transfer(db, data.product_id, data.from_warehouse, data.to_warehouse, data.quantity)
    db.commit()
    log_action(
        db,
        getattr(current_user, "username", None),
        "move_stock",
        "stock_transfer",
        None,
        f"product={data.product_id} qty={data.quantity} from={data.from_warehouse} to={data.to_warehouse}"
    )
    db.commit()
    return {"message": "Stock moved successfully", **result}


@router.get("/history")
def transfer_history(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    warehouses = {w.id: w for w in db.query(Warehouse).all()}
    products = {p.id: p for p in db.query(Product).all()}
    rows = (
        db.query(StockMovement)
        .filter(StockMovement.reference_type == "stock_transfer")
        .order_by(StockMovement.id.desc())
        .all()
    )
    return [
        {
            "id": r.id,
            "created_at": r.created_at.isoformat() if r.created_at else None,
            "product_id": r.product_id,
            "product_name": products[r.product_id].name if r.product_id in products else str(r.product_id),
            "warehouse_id": r.warehouse_id,
            "warehouse_name": warehouses[r.warehouse_id].name if r.warehouse_id in warehouses else str(r.warehouse_id),
            "movement_type": r.movement_type,
            "quantity": r.quantity,
            "note": r.note,
        }
        for r in rows
    ]


@router.post("/request", response_model=TransferRequestResponse)
def create_transfer_request(
    data: TransferRequestCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    if data.quantity <= 0:
        raise HTTPException(status_code=400, detail="Quantity must be greater than 0")
    if data.from_warehouse_id == data.to_warehouse_id:
        raise HTTPException(status_code=400, detail="Source and target warehouses must be different")

    product = db.query(Product).filter(Product.id == data.product_id).first()
    source_wh = db.query(Warehouse).filter(Warehouse.id == data.from_warehouse_id).first()
    target_wh = db.query(Warehouse).filter(Warehouse.id == data.to_warehouse_id).first()
    if not product or not source_wh or not target_wh:
        raise HTTPException(status_code=404, detail="Product or warehouse not found")

    row = TransferRequest(**data.model_dump(), status="pending")
    db.add(row)
    db.commit()
    db.refresh(row)
    log_action(db, getattr(current_user, "username", None), "create", "transfer_request", row.id, row.note)
    db.commit()
    return row


@router.get("/requests", response_model=list[TransferRequestResponse])
def get_transfer_requests(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    return db.query(TransferRequest).order_by(TransferRequest.id.desc()).all()


@router.post("/requests/{request_id}/status", response_model=TransferRequestResponse)
def update_transfer_request_status(
    request_id: int,
    data: TransferRequestStatusUpdate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    row = db.query(TransferRequest).filter(TransferRequest.id == request_id).first()
    if not row:
        raise HTTPException(status_code=404, detail="Transfer request not found")

    if data.status not in {"approved", "rejected", "pending"}:
        raise HTTPException(status_code=400, detail="Invalid status")

    if data.status == "approved":
        if not _can_approve_transfer(current_user, db):
            raise HTTPException(status_code=403, detail="You do not have permission to approve transfer requests")
        scope = _scope_for_user(db, current_user.id)
        source_wh = db.query(Warehouse).filter(Warehouse.id == row.from_warehouse_id).first()
        target_wh = db.query(Warehouse).filter(Warehouse.id == row.to_warehouse_id).first()
        if scope and ((source_wh and not _within_scope(scope, source_wh)) or (target_wh and not _within_scope(scope, target_wh))):
            raise HTTPException(status_code=403, detail="Transfer is outside your assigned scope")
        _execute_transfer(db, row.product_id, row.from_warehouse_id, row.to_warehouse_id, row.quantity)

    row.status = data.status
    db.commit()
    db.refresh(row)
    log_action(db, getattr(current_user, "username", None), "update_status", "transfer_request", row.id, row.status)
    db.commit()
    return row
