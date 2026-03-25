import shutil
from pathlib import Path

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from sqlalchemy import or_
from sqlalchemy.orm import Session

from backend.audit import log_action
from backend.database import get_db
from backend.dependencies import get_current_user
from backend.models import Product
from backend.schemas import ProductCreate, ProductResponse

router = APIRouter(prefix="/products", tags=["Products"])

PRODUCT_UPLOAD_DIR = Path("uploads/products")
PRODUCT_UPLOAD_DIR.mkdir(parents=True, exist_ok=True)


@router.post("/", response_model=ProductResponse)
def create_product(
    product: ProductCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    exists = db.query(Product).filter(Product.part_number == product.part_number).first()
    if exists:
        raise HTTPException(status_code=400, detail="Part number already exists")

    if product.barcode:
        barcode_exists = db.query(Product).filter(Product.barcode == product.barcode).first()
        if barcode_exists:
            raise HTTPException(status_code=400, detail="Barcode already exists")

    if product.qr_code:
        qr_exists = db.query(Product).filter(Product.qr_code == product.qr_code).first()
        if qr_exists:
            raise HTTPException(status_code=400, detail="QR code already exists")

    new_product = Product(**product.model_dump())
    db.add(new_product)
    db.commit()
    db.refresh(new_product)
    log_action(db, getattr(current_user, "username", None), "create", "product", new_product.id, f"Created {new_product.part_number}")
    db.commit()
    return new_product


@router.get("/", response_model=list[ProductResponse])
def get_products(db: Session = Depends(get_db)):
    return db.query(Product).order_by(Product.id.asc()).all()


@router.get("/by-code/{code}", response_model=ProductResponse)
def get_product_by_code(code: str, db: Session = Depends(get_db)):
    product = db.query(Product).filter(
        or_(
            Product.part_number == code,
            Product.barcode == code,
            Product.qr_code == code,
        )
    ).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    return product


@router.post("/{product_id}/upload-image", response_model=ProductResponse)
def upload_product_image(
    product_id: int,
    image: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    product = db.query(Product).filter(Product.id == product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")

    filename = f"product_{product_id}_{image.filename}"
    file_path = PRODUCT_UPLOAD_DIR / filename
    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(image.file, buffer)

    product.image_path = f"/uploads/products/{filename}"
    db.commit()
    db.refresh(product)
    log_action(db, getattr(current_user, "username", None), "upload_image", "product", product.id, filename)
    db.commit()
    return product
