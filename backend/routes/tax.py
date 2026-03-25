from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from backend.database import get_db
from backend.models import TaxRate, TaxTransaction, Sale, Purchase

router = APIRouter(prefix="/tax", tags=["Tax"])

@router.post("/rates")
def create_rate(name:str,rate:float,db:Session=Depends(get_db)):
    db.add(TaxRate(name=name,rate=rate))
    db.commit()
    return {"ok":True}

@router.get("/rates")
def list_rates(db:Session=Depends(get_db)):
    return db.query(TaxRate).all()

@router.post("/calculate/sale/{sale_id}")
def calc_sale(sale_id:int,db:Session=Depends(get_db)):
    sale=db.query(Sale).get(sale_id)
    rate=db.query(TaxRate).first()
    if not sale or not rate:
        return {"error":"missing"}
    total=float(getattr(sale,"total",0))
    tax=total*rate.rate/100
    db.add(TaxTransaction(reference_type="sale",reference_id=sale_id,amount=total,tax_amount=tax))
    db.commit()
    return {"tax":tax}

@router.post("/calculate/purchase/{purchase_id}")
def calc_purchase(purchase_id:int,db:Session=Depends(get_db)):
    purchase=db.query(Purchase).get(purchase_id)
    rate=db.query(TaxRate).first()
    if not purchase or not rate:
        return {"error":"missing"}
    total=float(getattr(purchase,"total",0))
    tax=total*rate.rate/100
    db.add(TaxTransaction(reference_type="purchase",reference_id=purchase_id,amount=total,tax_amount=tax))
    db.commit()
    return {"tax":tax}

@router.get("/report")
def report(db:Session=Depends(get_db)):
    rows=db.query(TaxTransaction).all()
    total_tax=sum(r.tax_amount for r in rows)
    return {"transactions":len(rows),"total_tax":total_tax}
