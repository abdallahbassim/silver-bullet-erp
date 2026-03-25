from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from backend.audit import log_action
from backend.database import get_db
from backend.dependencies import get_current_user
from backend.models import Customer, Product, Quotation, QuotationItem, Sale, SaleItem, SalesOrder, SalesOrderItem, Stock, StockMovement
from backend.schemas import QuotationCreate, SalesOrderCreate

router = APIRouter(prefix="/sales-pipeline", tags=["Sales Pipeline"])


@router.get("/quotations")
def list_quotations(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    rows = db.query(Quotation).order_by(Quotation.id.desc()).all()
    items = db.query(QuotationItem).all()
    by_q = {}
    for item in items:
        by_q.setdefault(item.quotation_id, []).append(item)
    return [
        {
            "id": q.id,
            "customer_id": q.customer_id,
            "warehouse_id": q.warehouse_id,
            "status": q.status,
            "total_amount": q.total_amount,
            "notes": q.notes,
            "created_at": q.created_at.isoformat() if q.created_at else None,
            "items": [
                {
                    "id": i.id,
                    "product_id": i.product_id,
                    "quantity": i.quantity,
                    "unit_price": i.unit_price,
                    "line_total": i.line_total,
                } for i in by_q.get(q.id, [])
            ],
        }
        for q in rows
    ]


@router.post("/quotations")
def create_quotation(
    data: QuotationCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    customer = db.query(Customer).filter(Customer.id == data.customer_id).first()
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")
    if not data.items:
        raise HTTPException(status_code=400, detail="At least one item is required")

    quotation = Quotation(
        customer_id=data.customer_id,
        warehouse_id=data.warehouse_id,
        status="draft",
        total_amount=0,
        notes=data.notes,
    )
    db.add(quotation)
    db.flush()

    total = 0.0
    for item in data.items:
        product = db.query(Product).filter(Product.id == item.product_id).first()
        if not product:
            raise HTTPException(status_code=404, detail=f"Product {item.product_id} not found")
        line_total = float(item.quantity) * float(item.unit_price)
        total += line_total
        db.add(QuotationItem(
            quotation_id=quotation.id,
            product_id=item.product_id,
            quantity=item.quantity,
            unit_price=float(item.unit_price),
            line_total=line_total,
        ))

    quotation.total_amount = total
    db.commit()
    db.refresh(quotation)
    log_action(db, getattr(current_user, "username", None), "create", "quotation", quotation.id, quotation.notes)
    db.commit()
    return {"message": "Quotation created", "id": quotation.id}


@router.post("/quotations/{quotation_id}/approve")
def approve_quotation(
    quotation_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    row = db.query(Quotation).filter(Quotation.id == quotation_id).first()
    if not row:
        raise HTTPException(status_code=404, detail="Quotation not found")
    row.status = "approved"
    db.commit()
    return {"message": "Quotation approved", "id": row.id}


@router.post("/quotations/{quotation_id}/to-sales-order")
def convert_quotation_to_sales_order(
    quotation_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    quotation = db.query(Quotation).filter(Quotation.id == quotation_id).first()
    if not quotation:
        raise HTTPException(status_code=404, detail="Quotation not found")

    items = db.query(QuotationItem).filter(QuotationItem.quotation_id == quotation.id).all()
    if not items:
        raise HTTPException(status_code=400, detail="Quotation has no items")

    sales_order = SalesOrder(
        customer_id=quotation.customer_id,
        warehouse_id=quotation.warehouse_id,
        quotation_id=quotation.id,
        status="open",
        total_amount=quotation.total_amount,
        notes=quotation.notes,
    )
    db.add(sales_order)
    db.flush()

    for item in items:
        db.add(SalesOrderItem(
            sales_order_id=sales_order.id,
            product_id=item.product_id,
            quantity=item.quantity,
            unit_price=float(item.unit_price),
            line_total=float(item.line_total),
        ))

    quotation.status = "converted"
    db.commit()
    return {"message": "Quotation converted to sales order", "sales_order_id": sales_order.id}


@router.get("/sales-orders")
def list_sales_orders(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    rows = db.query(SalesOrder).order_by(SalesOrder.id.desc()).all()
    items = db.query(SalesOrderItem).all()
    by_so = {}
    for item in items:
        by_so.setdefault(item.sales_order_id, []).append(item)
    return [
        {
            "id": so.id,
            "customer_id": so.customer_id,
            "warehouse_id": so.warehouse_id,
            "quotation_id": so.quotation_id,
            "status": so.status,
            "total_amount": so.total_amount,
            "notes": so.notes,
            "created_at": so.created_at.isoformat() if so.created_at else None,
            "items": [
                {
                    "id": i.id,
                    "product_id": i.product_id,
                    "quantity": i.quantity,
                    "unit_price": i.unit_price,
                    "line_total": i.line_total,
                } for i in by_so.get(so.id, [])
            ],
        }
        for so in rows
    ]


@router.post("/sales-orders/{sales_order_id}/to-invoice")
def convert_sales_order_to_invoice(
    sales_order_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    so = db.query(SalesOrder).filter(SalesOrder.id == sales_order_id).first()
    if not so:
        raise HTTPException(status_code=404, detail="Sales order not found")
    if so.status != "open":
        raise HTTPException(status_code=400, detail="Sales order is not open")

    items = db.query(SalesOrderItem).filter(SalesOrderItem.sales_order_id == so.id).all()
    if not items:
        raise HTTPException(status_code=400, detail="Sales order has no items")

    sale = Sale(
        customer_id=so.customer_id,
        warehouse_id=so.warehouse_id,
        paid_amount=0,
        payment_status="unpaid",
        total_amount=0,
    )
    db.add(sale)
    db.flush()

    total = 0.0
    for item in items:
        stock = db.query(Stock).filter(Stock.product_id == item.product_id, Stock.warehouse_id == so.warehouse_id).first()
        if not stock or int(stock.quantity or 0) < int(item.quantity or 0):
            raise HTTPException(status_code=400, detail=f"Not enough stock for product {item.product_id}")

        line_total = float(item.line_total or 0)
        total += line_total
        db.add(SaleItem(
            sale_id=sale.id,
            product_id=item.product_id,
            quantity=item.quantity,
            unit_price=float(item.unit_price),
            line_total=line_total,
        ))
        stock.quantity -= int(item.quantity or 0)
        db.add(StockMovement(
            product_id=item.product_id,
            warehouse_id=so.warehouse_id,
            movement_type="sale",
            quantity=-int(item.quantity or 0),
            reference_type="sale",
            reference_id=sale.id,
            note=f"Invoiced from sales order #{so.id}",
        ))

    sale.total_amount = total
    so.status = "invoiced"
    db.commit()
    log_action(db, getattr(current_user, "username", None), "convert", "sales_order", so.id, f"sale={sale.id}")
    db.commit()
    return {"message": "Sales order converted to invoice", "sale_id": sale.id}
