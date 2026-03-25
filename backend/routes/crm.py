from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from backend.database import get_db
from backend.dependencies import get_current_user
from backend.models import Lead
from backend.schemas import LeadCreate

router = APIRouter(prefix="/crm", tags=["CRM"])

@router.get("/leads")
def list_leads(db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    return db.query(Lead).all()

@router.post("/leads")
def create_lead(data: LeadCreate, db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    if db.query(Lead).filter(Lead.lead_code == data.lead_code).first():
        raise HTTPException(400, "lead_code exists")
    row = Lead(**data.model_dump())
    db.add(row)
    db.commit()
    db.refresh(row)
    return {"message":"Lead created", "id":row.id}

@router.post("/leads/{id}/status")
def update_status(id:int, status:str, db:Session=Depends(get_db), current_user=Depends(get_current_user)):
    row = db.query(Lead).filter(Lead.id==id).first()
    if not row: raise HTTPException(404,"Not found")
    row.status = status
    db.commit()
    return {"message":"updated"}
