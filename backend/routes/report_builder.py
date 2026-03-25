from io import BytesIO
import csv

import pandas as pd
from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session

from backend.database import get_db
from backend.dependencies import get_current_user
from backend.models import Product, Purchase, ReportTemplate, Sale, Stock, Warehouse
from backend.schemas import ReportRunRequest, ReportTemplateCreate

router = APIRouter(prefix="/report-builder", tags=["Report Builder"])


def _rows_for_type(db: Session, report_type: str):
    if report_type == "sales":
        rows = db.query(Sale).order_by(Sale.id.desc()).all()
        return [
            {
                "id": r.id,
                "customer_id": r.customer_id,
                "warehouse_id": r.warehouse_id,
                "total_amount": float(r.total_amount or 0),
                "paid_amount": float(r.paid_amount or 0),
                "payment_status": r.payment_status,
                "created_at": r.created_at.isoformat() if r.created_at else None,
            }
            for r in rows
        ]
    if report_type == "purchases":
        rows = db.query(Purchase).order_by(Purchase.id.desc()).all()
        return [
            {
                "id": r.id,
                "supplier_id": r.supplier_id,
                "warehouse_id": r.warehouse_id,
                "total_amount": float(r.total_amount or 0),
                "paid_amount": float(r.paid_amount or 0),
                "payment_status": r.payment_status,
                "created_at": r.created_at.isoformat() if r.created_at else None,
            }
            for r in rows
        ]
    if report_type == "stock":
        rows = db.query(Stock, Product, Warehouse).join(Product, Product.id == Stock.product_id).join(Warehouse, Warehouse.id == Stock.warehouse_id).all()
        return [
            {
                "product_id": s.product_id,
                "part_number": p.part_number,
                "product_name": p.name,
                "warehouse_id": s.warehouse_id,
                "warehouse_name": w.name,
                "quantity": int(s.quantity or 0),
                "company_id": getattr(w, "company_id", None),
                "branch_id": getattr(w, "branch_id", None),
            }
            for s, p, w in rows
        ]
    raise HTTPException(status_code=400, detail="Unsupported report_type")


def _apply_filters(rows: list[dict], filters: dict):
    if not filters:
        return rows
    out = rows
    for key, value in filters.items():
        if value in [None, "", []]:
            continue
        out = [r for r in out if str(r.get(key)) == str(value)]
    return out


def _select_columns(rows: list[dict], columns: list[str]):
    if not rows:
        return []
    if not columns:
        return rows
    return [{col: row.get(col) for col in columns} for row in rows]


@router.get("/templates")
def list_templates(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    rows = db.query(ReportTemplate).order_by(ReportTemplate.id.desc()).all()
    return [
        {
            "id": r.id,
            "name": r.name,
            "report_type": r.report_type,
            "columns_json": r.columns_json,
            "filters_json": r.filters_json,
            "created_by_user_id": r.created_by_user_id,
            "created_at": r.created_at.isoformat() if r.created_at else None,
        }
        for r in rows
    ]


@router.post("/templates")
def create_template(
    data: ReportTemplateCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    row = ReportTemplate(
        name=data.name,
        report_type=data.report_type,
        columns_json=data.columns_json,
        filters_json=data.filters_json,
        created_by_user_id=getattr(current_user, "id", None),
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    return {"message": "Report template created", "id": row.id}


@router.post("/run")
def run_report(
    data: ReportRunRequest,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    rows = _rows_for_type(db, data.report_type)
    rows = _apply_filters(rows, data.filters)
    rows = _select_columns(rows, data.columns)
    return {"rows": rows, "count": len(rows)}


@router.get("/available-columns/{report_type}")
def available_columns(
    report_type: str,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    rows = _rows_for_type(db, report_type)
    keys = list(rows[0].keys()) if rows else []
    return {"report_type": report_type, "columns": keys}


@router.post("/export/csv")
def export_csv(
    data: ReportRunRequest,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    rows = _rows_for_type(db, data.report_type)
    rows = _apply_filters(rows, data.filters)
    rows = _select_columns(rows, data.columns)
    output = BytesIO()
    text = ""
    if rows:
        fieldnames = list(rows[0].keys())
        import io
        s = io.StringIO()
        writer = csv.DictWriter(s, fieldnames=fieldnames)
        writer.writeheader()
        writer.writerows(rows)
        text = s.getvalue()
    output.write(text.encode("utf-8-sig"))
    output.seek(0)
    return StreamingResponse(output, media_type="text/csv", headers={"Content-Disposition": f"attachment; filename={data.report_type}_report.csv"})


@router.post("/export/xlsx")
def export_xlsx(
    data: ReportRunRequest,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    rows = _rows_for_type(db, data.report_type)
    rows = _apply_filters(rows, data.filters)
    rows = _select_columns(rows, data.columns)
    df = pd.DataFrame(rows)
    output = BytesIO()
    df.to_excel(output, index=False)
    output.seek(0)
    return StreamingResponse(output, media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", headers={"Content-Disposition": f"attachment; filename={data.report_type}_report.xlsx"})
