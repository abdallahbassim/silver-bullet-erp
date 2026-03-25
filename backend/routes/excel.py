from io import BytesIO
from datetime import datetime, timedelta

import pandas as pd
from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, Query
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session

from backend.database import get_db
from backend.dependencies import get_current_user
from backend.models import Product, Sale, Purchase, StockMovement

router = APIRouter(prefix="/excel", tags=["Excel"])


def _parse_date_range(date_from: str | None, date_to: str | None):
    start = None
    end = None
    if date_from:
        start = datetime.fromisoformat(date_from)
    if date_to:
        end = datetime.fromisoformat(date_to) + timedelta(days=1)
    return start, end


@router.get("/products/export")
def export_products(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    products = db.query(Product).order_by(Product.id.asc()).all()
    rows = [
        {
            "id": p.id,
            "part_number": p.part_number,
            "name": p.name,
            "machine_model": p.machine_model,
            "barcode": p.barcode,
            "qr_code": p.qr_code,
            "purchase_price": p.purchase_price,
            "sale_price": p.sale_price,
            "image_path": p.image_path,
        }
        for p in products
    ]
    df = pd.DataFrame(rows)
    output = BytesIO()
    df.to_excel(output, index=False)
    output.seek(0)

    return StreamingResponse(
        output,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": "attachment; filename=products.xlsx"},
    )


@router.post("/products/import")
async def import_products(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    if not file.filename.endswith(".xlsx"):
        raise HTTPException(status_code=400, detail="Please upload an .xlsx file")

    content = await file.read()
    df = pd.read_excel(BytesIO(content))

    created = 0
    skipped = 0
    errors = []

    for idx, row in df.iterrows():
        row_no = idx + 2
        part_number = str(row.get("part_number", "")).strip()
        name = str(row.get("name", "")).strip()
        barcode = None if pd.isna(row.get("barcode")) else str(row.get("barcode")).strip()
        qr_code = None if pd.isna(row.get("qr_code")) else str(row.get("qr_code")).strip()

        if not part_number:
            skipped += 1
            errors.append({"row": row_no, "field": "part_number", "message": "part_number is required"})
            continue

        if not name:
            skipped += 1
            errors.append({"row": row_no, "field": "name", "message": "name is required"})
            continue

        exists = db.query(Product).filter(Product.part_number == part_number).first()
        if exists:
            skipped += 1
            errors.append({"row": row_no, "field": "part_number", "message": "part_number already exists"})
            continue

        if barcode:
            barcode_exists = db.query(Product).filter(Product.barcode == barcode).first()
            if barcode_exists:
                skipped += 1
                errors.append({"row": row_no, "field": "barcode", "message": "barcode already exists"})
                continue

        if qr_code:
            qr_exists = db.query(Product).filter(Product.qr_code == qr_code).first()
            if qr_exists:
                skipped += 1
                errors.append({"row": row_no, "field": "qr_code", "message": "qr_code already exists"})
                continue

        try:
            purchase_price = None if pd.isna(row.get("purchase_price")) else float(row.get("purchase_price"))
            sale_price = None if pd.isna(row.get("sale_price")) else float(row.get("sale_price"))
        except Exception:
            skipped += 1
            errors.append({"row": row_no, "field": "price", "message": "purchase_price or sale_price is not numeric"})
            continue

        product = Product(
            part_number=part_number,
            name=name,
            machine_model=None if pd.isna(row.get("machine_model")) else str(row.get("machine_model")),
            barcode=barcode or None,
            qr_code=qr_code or None,
            purchase_price=purchase_price,
            sale_price=sale_price,
        )
        db.add(product)
        created += 1

    db.commit()
    return {"created": created, "skipped": skipped, "errors": errors[:100]}


@router.get("/profit-report/export")
def export_profit_report(
    date_from: str | None = Query(default=None),
    date_to: str | None = Query(default=None),
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    sales_q = db.query(Sale)
    purchases_q = db.query(Purchase)
    start, end = _parse_date_range(date_from, date_to)
    if start:
        sales_q = sales_q.filter(Sale.created_at >= start)
        purchases_q = purchases_q.filter(Purchase.created_at >= start)
    if end:
        sales_q = sales_q.filter(Sale.created_at < end)
        purchases_q = purchases_q.filter(Purchase.created_at < end)

    sales = sales_q.all()
    purchases = purchases_q.all()
    rows = [{
        "sales_total": sum(x.total_amount for x in sales),
        "purchases_total": sum(x.total_amount for x in purchases),
        "gross_profit": sum(x.total_amount for x in sales) - sum(x.total_amount for x in purchases),
        "sales_count": len(sales),
        "purchases_count": len(purchases),
    }]
    df = pd.DataFrame(rows)
    output = BytesIO()
    df.to_excel(output, index=False)
    output.seek(0)
    return StreamingResponse(
        output,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": "attachment; filename=profit_report.xlsx"},
    )


@router.get("/stock-movements/export")
def export_stock_movements(
    product_id: int | None = Query(default=None),
    date_from: str | None = Query(default=None),
    date_to: str | None = Query(default=None),
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    q = db.query(StockMovement)
    if product_id:
        q = q.filter(StockMovement.product_id == product_id)
    start, end = _parse_date_range(date_from, date_to)
    if start:
        q = q.filter(StockMovement.created_at >= start)
    if end:
        q = q.filter(StockMovement.created_at < end)

    rows = q.order_by(StockMovement.id.desc()).all()
    data = [{
        "id": r.id,
        "product_id": r.product_id,
        "warehouse_id": r.warehouse_id,
        "movement_type": r.movement_type,
        "quantity": r.quantity,
        "reference_type": r.reference_type,
        "reference_id": r.reference_id,
        "note": r.note,
        "created_at": r.created_at.isoformat() if r.created_at else None,
    } for r in rows]
    df = pd.DataFrame(data)
    output = BytesIO()
    df.to_excel(output, index=False)
    output.seek(0)
    return StreamingResponse(
        output,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": "attachment; filename=stock_movements.xlsx"},
    )
