from fastapi import APIRouter, Depends
from sqlalchemy import cast, or_, String
from sqlalchemy.orm import Session

from backend.database import get_db
from backend.dependencies import get_current_user
from backend.models import Customer, Employee, Product, Purchase, Sale, Supplier, Warehouse

router = APIRouter(prefix="/search", tags=["Search"])


@router.get("/")
def global_search(
    q: str,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    term = f"%{q}%"

    products = db.query(Product).filter(
        or_(
            Product.part_number.ilike(term),
            Product.name.ilike(term),
            Product.barcode.ilike(term),
            Product.qr_code.ilike(term),
        )
    ).limit(10).all()

    customers = db.query(Customer).filter(Customer.name.ilike(term)).limit(10).all()
    suppliers = db.query(Supplier).filter(Supplier.name.ilike(term)).limit(10).all()
    warehouses = db.query(Warehouse).filter(
        or_(Warehouse.name.ilike(term), Warehouse.location.ilike(term))
    ).limit(10).all()
    employees = db.query(Employee).filter(
        or_(Employee.full_name.ilike(term), Employee.job_title.ilike(term))
    ).limit(10).all()

    sales = db.query(Sale).filter(cast(Sale.id, String).ilike(term)).limit(10).all()
    purchases = db.query(Purchase).filter(cast(Purchase.id, String).ilike(term)).limit(10).all()

    return {
        "products": [
            {
                "id": x.id,
                "part_number": x.part_number,
                "name": x.name,
                "barcode": x.barcode,
                "qr_code": x.qr_code,
                "image_path": x.image_path,
            }
            for x in products
        ],
        "customers": [{"id": x.id, "name": x.name, "balance": x.balance} for x in customers],
        "suppliers": [{"id": x.id, "name": x.name, "balance": x.balance} for x in suppliers],
        "warehouses": [{"id": x.id, "name": x.name, "location": x.location} for x in warehouses],
        "employees": [{"id": x.id, "full_name": x.full_name, "job_title": x.job_title} for x in employees],
        "sales": [{"id": x.id, "total_amount": x.total_amount, "payment_status": x.payment_status} for x in sales],
        "purchases": [{"id": x.id, "total_amount": x.total_amount, "payment_status": x.payment_status} for x in purchases],
    }
