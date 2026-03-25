from io import BytesIO

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse
from reportlab.lib.pagesizes import A4
from reportlab.pdfgen import canvas
from sqlalchemy.orm import Session, joinedload

from backend.database import get_db
from backend.dependencies import get_current_user
from backend.models import CompanySetting, Customer, Purchase, Sale, Supplier, Warehouse

router = APIRouter(prefix="/pdf", tags=["PDF"])


def _draw_invoice_header(pdf, settings, title, doc_no, date_text):
    width, height = A4
    pdf.setTitle(doc_no)
    pdf.setFont("Helvetica-Bold", 18)
    pdf.drawString(40, height - 50, settings.company_name_en if settings else "ERP System")
    pdf.setFont("Helvetica", 11)
    if settings and settings.company_name_ar:
        pdf.drawString(40, height - 68, settings.company_name_ar)
    pdf.setFont("Helvetica-Bold", 16)
    pdf.drawRightString(width - 40, height - 50, title)
    pdf.setFont("Helvetica", 10)
    pdf.drawRightString(width - 40, height - 68, doc_no)
    pdf.drawRightString(width - 40, height - 84, date_text or "")
    pdf.line(40, height - 95, width - 40, height - 95)
    return width, height


def _draw_items_table(pdf, items, start_y, show_prices=True):
    y = start_y
    pdf.setFont("Helvetica-Bold", 10)
    pdf.drawString(40, y, "Product ID")
    pdf.drawString(180, y, "Qty")
    if show_prices:
        pdf.drawString(260, y, "Unit Price")
        pdf.drawString(380, y, "Line Total")
    y -= 14
    pdf.line(40, y, 555, y)
    y -= 16

    pdf.setFont("Helvetica", 10)
    for item in items:
        if y < 120:
            pdf.showPage()
            y = 780
            pdf.setFont("Helvetica", 10)
        pdf.drawString(40, y, str(item.product_id))
        pdf.drawString(180, y, str(item.quantity))
        if show_prices:
            pdf.drawString(260, y, f"{item.unit_price:.2f}")
            pdf.drawString(380, y, f"{item.line_total:.2f}")
        y -= 18
    return y


@router.get("/sales-invoice/{sale_id}")
def sales_invoice_pdf(
    sale_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    sale = db.query(Sale).options(joinedload(Sale.items)).filter(Sale.id == sale_id).first()
    if not sale:
        raise HTTPException(status_code=404, detail="Sale not found")

    customer = db.query(Customer).filter(Customer.id == sale.customer_id).first()
    warehouse = db.query(Warehouse).filter(Warehouse.id == sale.warehouse_id).first()
    settings = db.query(CompanySetting).first()

    buffer = BytesIO()
    pdf = canvas.Canvas(buffer, pagesize=A4)
    width, height = _draw_invoice_header(
        pdf,
        settings,
        "Sales Invoice",
        f"SINV-{sale.id:06d}",
        sale.created_at.isoformat() if sale.created_at else "",
    )

    pdf.setFont("Helvetica", 11)
    pdf.drawString(40, height - 125, f"Customer: {customer.name if customer else sale.customer_id}")
    pdf.drawString(40, height - 142, f"Warehouse: {warehouse.name if warehouse else sale.warehouse_id}")
    pdf.drawString(40, height - 159, f"Status: {sale.payment_status}")
    pdf.drawString(40, height - 176, f"Paid: {sale.paid_amount:.2f}")

    y = _draw_items_table(pdf, sale.items, height - 210, show_prices=True)

    pdf.setFont("Helvetica-Bold", 12)
    pdf.drawRightString(width - 40, y - 10, f"Total: {sale.total_amount:.2f}")

    if settings and settings.invoice_footer_text:
        pdf.setFont("Helvetica", 10)
        pdf.drawCentredString(width / 2, 40, settings.invoice_footer_text)

    pdf.save()
    buffer.seek(0)
    return StreamingResponse(
        buffer,
        media_type="application/pdf",
        headers={"Content-Disposition": f"attachment; filename=sales_invoice_{sale.id}.pdf"},
    )


@router.get("/purchase-invoice/{purchase_id}")
def purchase_invoice_pdf(
    purchase_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    purchase = db.query(Purchase).options(joinedload(Purchase.items)).filter(Purchase.id == purchase_id).first()
    if not purchase:
        raise HTTPException(status_code=404, detail="Purchase not found")

    supplier = db.query(Supplier).filter(Supplier.id == purchase.supplier_id).first()
    warehouse = db.query(Warehouse).filter(Warehouse.id == purchase.warehouse_id).first()
    settings = db.query(CompanySetting).first()

    buffer = BytesIO()
    pdf = canvas.Canvas(buffer, pagesize=A4)
    width, height = _draw_invoice_header(
        pdf,
        settings,
        "Purchase Invoice",
        f"PINV-{purchase.id:06d}",
        purchase.created_at.isoformat() if purchase.created_at else "",
    )

    pdf.setFont("Helvetica", 11)
    pdf.drawString(40, height - 125, f"Supplier: {supplier.name if supplier else purchase.supplier_id}")
    pdf.drawString(40, height - 142, f"Warehouse: {warehouse.name if warehouse else purchase.warehouse_id}")
    pdf.drawString(40, height - 159, f"Status: {purchase.payment_status}")
    pdf.drawString(40, height - 176, f"Paid: {purchase.paid_amount:.2f}")

    y = _draw_items_table(pdf, purchase.items, height - 210, show_prices=True)

    pdf.setFont("Helvetica-Bold", 12)
    pdf.drawRightString(width - 40, y - 10, f"Total: {purchase.total_amount:.2f}")

    if settings and settings.invoice_footer_text:
        pdf.setFont("Helvetica", 10)
        pdf.drawCentredString(width / 2, 40, settings.invoice_footer_text)

    pdf.save()
    buffer.seek(0)
    return StreamingResponse(
        buffer,
        media_type="application/pdf",
        headers={"Content-Disposition": f"attachment; filename=purchase_invoice_{purchase.id}.pdf"},
    )


@router.get("/delivery-note/{sale_id}")
def delivery_note_pdf(
    sale_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    sale = db.query(Sale).options(joinedload(Sale.items)).filter(Sale.id == sale_id).first()
    if not sale:
        raise HTTPException(status_code=404, detail="Sale not found")

    customer = db.query(Customer).filter(Customer.id == sale.customer_id).first()
    warehouse = db.query(Warehouse).filter(Warehouse.id == sale.warehouse_id).first()
    settings = db.query(CompanySetting).first()

    buffer = BytesIO()
    pdf = canvas.Canvas(buffer, pagesize=A4)
    width, height = _draw_invoice_header(
        pdf,
        settings,
        "Delivery Note",
        f"DLV-{sale.id:06d}",
        sale.created_at.isoformat() if sale.created_at else "",
    )

    pdf.setFont("Helvetica", 11)
    pdf.drawString(40, height - 125, f"Customer: {customer.name if customer else sale.customer_id}")
    pdf.drawString(40, height - 142, f"Warehouse: {warehouse.name if warehouse else sale.warehouse_id}")
    pdf.drawString(40, height - 159, "Purpose: Goods Delivery")

    y = _draw_items_table(pdf, sale.items, height - 200, show_prices=False)

    pdf.setFont("Helvetica", 11)
    pdf.drawString(40, y - 30, "Receiver Signature: ____________________")
    pdf.drawString(320, y - 30, "Issued By: ____________________")

    if settings and settings.invoice_footer_text:
        pdf.setFont("Helvetica", 10)
        pdf.drawCentredString(width / 2, 40, settings.invoice_footer_text)

    pdf.save()
    buffer.seek(0)
    return StreamingResponse(
        buffer,
        media_type="application/pdf",
        headers={"Content-Disposition": f"attachment; filename=delivery_note_{sale.id}.pdf"},
    )
