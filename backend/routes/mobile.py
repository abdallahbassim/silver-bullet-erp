
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from backend.database import get_db
from backend.dependencies import get_current_user
from backend.models import Product, Sale, ServiceJob

router = APIRouter(prefix="/mobile", tags=["Mobile"])

@router.get("/dashboard")
def dashboard(db: Session = Depends(get_db), user=Depends(get_current_user)):
    return {
        "products": db.query(Product).count(),
        "sales": db.query(Sale).count()
    }

@router.get("/products/search")
def search(q: str, db: Session = Depends(get_db), user=Depends(get_current_user)):
    rows = db.query(Product).filter(Product.name.ilike(f"%{q}%")).limit(10).all()
    return [{"id":r.id,"name":r.name,"price":float(r.sale_price or 0)} for r in rows]

@router.post("/scan")
def scan(code:str, db:Session=Depends(get_db), user=Depends(get_current_user)):
    p = db.query(Product).filter(Product.barcode==code).first()
    if not p:
        return {"found":False}
    return {"found":True,"product":{"name":p.name,"qty":getattr(p,"quantity",0)}}

@router.get("/jobs")
def jobs(db:Session=Depends(get_db), user=Depends(get_current_user)):
    rows = db.query(ServiceJob).all()
    return [{"id":j.id,"status":j.status} for j in rows]
