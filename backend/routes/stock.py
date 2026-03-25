from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from backend.database import get_db
from backend.models import Product, Stock, StockMovement, Warehouse
from backend.schemas import StockCreate, StockResponse, StockTransfer

router = APIRouter(prefix="/stock", tags=["Stock"])


@router.post("/add", response_model=StockResponse)
def add_stock(data: StockCreate, db: Session = Depends(get_db)):
    if data.quantity <= 0:
        raise HTTPException(status_code=400, detail="Quantity must be greater than 0")

    product = db.query(Product).filter(Product.id == data.product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")

    warehouse = db.query(Warehouse).filter(Warehouse.id == data.warehouse_id).first()
    if not warehouse:
        raise HTTPException(status_code=404, detail="Warehouse not found")

    stock = db.query(Stock).filter_by(
        product_id=data.product_id,
        warehouse_id=data.warehouse_id
    ).first()

    if stock:
        stock.quantity += data.quantity
    else:
        stock = Stock(**data.model_dump())
        db.add(stock)
        db.flush()

    db.add(StockMovement(
        product_id=data.product_id,
        warehouse_id=data.warehouse_id,
        movement_type="add",
        quantity=data.quantity,
        reference_type="manual_add",
        note="Manual stock add",
    ))

    db.commit()
    db.refresh(stock)
    return stock


@router.post("/transfer")
def transfer_stock(data: StockTransfer, db: Session = Depends(get_db)):
    if data.quantity <= 0:
        raise HTTPException(status_code=400, detail="Quantity must be greater than 0")

    if data.from_warehouse == data.to_warehouse:
        raise HTTPException(status_code=400, detail="Source and target warehouses must be different")

    product = db.query(Product).filter(Product.id == data.product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")

    source_warehouse = db.query(Warehouse).filter(Warehouse.id == data.from_warehouse).first()
    target_warehouse = db.query(Warehouse).filter(Warehouse.id == data.to_warehouse).first()

    if not source_warehouse or not target_warehouse:
        raise HTTPException(status_code=404, detail="Warehouse not found")

    source = db.query(Stock).filter_by(
        product_id=data.product_id,
        warehouse_id=data.from_warehouse
    ).first()

    if not source:
        raise HTTPException(status_code=400, detail="Source warehouse has no stock for this product")

    if source.quantity < data.quantity:
        raise HTTPException(status_code=400, detail="Not enough stock in source warehouse")

    target = db.query(Stock).filter_by(
        product_id=data.product_id,
        warehouse_id=data.to_warehouse
    ).first()

    source.quantity -= data.quantity

    if target:
        target.quantity += data.quantity
    else:
        target = Stock(
            product_id=data.product_id,
            warehouse_id=data.to_warehouse,
            quantity=data.quantity
        )
        db.add(target)

    db.add(StockMovement(
        product_id=data.product_id,
        warehouse_id=data.from_warehouse,
        movement_type="transfer_out",
        quantity=-data.quantity,
        reference_type="transfer",
        note=f"Transfer to warehouse {data.to_warehouse}",
    ))
    db.add(StockMovement(
        product_id=data.product_id,
        warehouse_id=data.to_warehouse,
        movement_type="transfer_in",
        quantity=data.quantity,
        reference_type="transfer",
        note=f"Transfer from warehouse {data.from_warehouse}",
    ))

    db.commit()

    return {"message": "Transfer successful"}


@router.get("/", response_model=list[StockResponse])
def get_stock(db: Session = Depends(get_db)):
    return db.query(Stock).order_by(Stock.id.asc()).all()
