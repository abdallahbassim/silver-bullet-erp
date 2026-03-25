from io import BytesIO

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse
from reportlab.lib.pagesizes import A4
from reportlab.pdfgen import canvas
from sqlalchemy.orm import Session, joinedload

from backend.database import get_db
from backend.dependencies import get_current_user
from backend.models import Purchase, Sale, Warehouse
from backend.scope_guard import enforce_warehouse_scope

router = APIRouter(prefix="/scoped-documents", tags=["Scoped Documents"])


def _render_doc(title: str, doc_no: str, warehouse_name: str, items: list[dict], total: float):
    buffer = BytesIO()
    pdf = canvas.Canvas(buffer, pagesize=A4)
    width, height = A4
    pdf.setFont("Helvetica-Bold", 18)
    pdf.drawString(40, height - 50, title)
    pdf.setFont("Helvetica", 11)
    pdf.drawString(40, height - 70, f"Document: {doc_no}")
    pdf.drawString(40, height - 86, f"Warehouse: {warehouse_name}")
    pdf.line(40, height - 100, width - 40, height - 100)
    y = height - 130
    pdf.setFont("Helvetica-Bold", 10)
    pdf.drawString(40, y, "Product")
    pdf.drawString(240, y, "Qty")
    pdf.drawString(320, y, "Unit Price")
    pdf.drawString(430, y, "Line Total")
    y -= 16
    pdf.line(40, y, width - 40, y)
    y -= 18
    pdf.setFont("Helvetica", 10)
    for item in items:
        if y < 80:
            pdf.showPage()
            y = height - 60
        pdf.drawString(40, y, str(item.get("product_id")))
        pdf.drawString(240, y, str(item.get("quantity")))
        pdf.drawString(320, y, f"{float(item.get('unit_price', 0)):.2f}")
        pdf.drawString(430, y, f"{float(item.get('line_total', 0)):.2f}")
        y -= 18
    pdf.setFont("Helvetica-Bold", 12)
    pdf.drawRightString(width - 40, y - 10, f"Total: {float(total):.2f}")
    pdf.save()
    buffer.seek(0)
    return buffer


@router.get("/sales/{sale_id}.pdf")
def sales_pdf_scoped(
    sale_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    sale = db.query(Sale).options(joinedload(Sale.items)).filter(Sale.id == sale_id).first()
    if not sale:
        raise HTTPException(status_code=404, detail="Sale not found")
    warehouse = enforce_warehouse_scope(db, current_user.id, sale.warehouse_id)
    pdf = _render_doc(
        "Scoped Sales Document",
        f"SALE-{sale.id:06d}",
        warehouse.name,
        [{"product_id": x.product_id, "quantity": x.quantity, "unit_price": x.unit_price, "line_total": x.line_total} for x in sale.items],
        sale.total_amount,
    )
    return StreamingResponse(pdf, media_type="application/pdf", headers={"Content-Disposition": f"attachment; filename=scoped_sale_{sale.id}.pdf"})


@router.get("/purchases/{purchase_id}.pdf")
def purchases_pdf_scoped(
    purchase_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    purchase = db.query(Purchase).options(joinedload(Purchase.items)).filter(Purchase.id == purchase_id).first()
    if not purchase:
        raise HTTPException(status_code=404, detail="Purchase not found")
    warehouse = enforce_warehouse_scope(db, current_user.id, purchase.warehouse_id)
    pdf = _render_doc(
        "Scoped Purchase Document",
        f"PUR-{purchase.id:06d}",
        warehouse.name,
        [{"product_id": x.product_id, "quantity": x.quantity, "unit_price": x.unit_price, "line_total": x.line_total} for x in purchase.items],
        purchase.total_amount,
    )
    return StreamingResponse(pdf, media_type="application/pdf", headers={"Content-Disposition": f"attachment; filename=scoped_purchase_{purchase.id}.pdf"})
