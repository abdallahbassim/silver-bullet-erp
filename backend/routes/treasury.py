from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from backend.audit import log_action
from backend.database import get_db
from backend.dependencies import get_current_user
from backend.models import Branch, Company, TreasuryAccount, TreasuryTransaction
from backend.schemas import TreasuryAccountCreate, TreasuryTransactionCreate

router = APIRouter(prefix="/treasury", tags=["Treasury"])


@router.get("/accounts")
def list_accounts(db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    rows = db.query(TreasuryAccount).order_by(TreasuryAccount.id.desc()).all()
    return [
        {
            "id": r.id,
            "account_code": r.account_code,
            "account_name": r.account_name,
            "account_type": r.account_type,
            "currency_code": r.currency_code,
            "opening_balance": float(r.opening_balance or 0),
            "current_balance": float(r.current_balance or 0),
            "company_id": r.company_id,
            "branch_id": r.branch_id,
            "is_active": r.is_active,
            "notes": r.notes,
            "created_at": r.created_at.isoformat() if r.created_at else None,
        }
        for r in rows
    ]


@router.post("/accounts")
def create_account(data: TreasuryAccountCreate, db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    if db.query(TreasuryAccount).filter(TreasuryAccount.account_code == data.account_code).first():
        raise HTTPException(status_code=400, detail="account_code already exists")
    if data.company_id and not db.query(Company).filter(Company.id == data.company_id).first():
        raise HTTPException(status_code=404, detail="Company not found")
    if data.branch_id and not db.query(Branch).filter(Branch.id == data.branch_id).first():
        raise HTTPException(status_code=404, detail="Branch not found")

    row = TreasuryAccount(
        account_code=data.account_code,
        account_name=data.account_name,
        account_type=data.account_type,
        currency_code=data.currency_code,
        opening_balance=float(data.opening_balance or 0),
        current_balance=float(data.opening_balance or 0),
        company_id=data.company_id,
        branch_id=data.branch_id,
        notes=data.notes,
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    log_action(db, getattr(current_user, "username", None), "create", "treasury_account", row.id, row.account_code)
    db.commit()
    return {"message": "Treasury account created", "id": row.id}


@router.get("/transactions")
def list_transactions(db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    rows = db.query(TreasuryTransaction).order_by(TreasuryTransaction.id.desc()).all()
    return [
        {
            "id": r.id,
            "transaction_code": r.transaction_code,
            "transaction_type": r.transaction_type,
            "from_account_id": r.from_account_id,
            "to_account_id": r.to_account_id,
            "amount": float(r.amount or 0),
            "reference_type": r.reference_type,
            "reference_id": r.reference_id,
            "description": r.description,
            "created_by": r.created_by,
            "created_at": r.created_at.isoformat() if r.created_at else None,
        }
        for r in rows
    ]


@router.post("/transactions")
def create_transaction(data: TreasuryTransactionCreate, db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    if db.query(TreasuryTransaction).filter(TreasuryTransaction.transaction_code == data.transaction_code).first():
        raise HTTPException(status_code=400, detail="transaction_code already exists")
    if float(data.amount or 0) <= 0:
        raise HTTPException(status_code=400, detail="amount must be > 0")

    from_account = db.query(TreasuryAccount).filter(TreasuryAccount.id == data.from_account_id).first() if data.from_account_id else None
    to_account = db.query(TreasuryAccount).filter(TreasuryAccount.id == data.to_account_id).first() if data.to_account_id else None

    if data.transaction_type in {"cash_out", "transfer"} and not from_account:
        raise HTTPException(status_code=404, detail="From account not found")
    if data.transaction_type in {"cash_in", "transfer"} and not to_account:
        raise HTTPException(status_code=404, detail="To account not found")

    amount = float(data.amount or 0)

    if from_account:
        if float(from_account.current_balance or 0) < amount:
            raise HTTPException(status_code=400, detail="Insufficient balance")
        from_account.current_balance = float(from_account.current_balance or 0) - amount

    if to_account:
        to_account.current_balance = float(to_account.current_balance or 0) + amount

    row = TreasuryTransaction(
        transaction_code=data.transaction_code,
        transaction_type=data.transaction_type,
        from_account_id=data.from_account_id,
        to_account_id=data.to_account_id,
        amount=amount,
        reference_type=data.reference_type,
        reference_id=data.reference_id,
        description=data.description,
        created_by=getattr(current_user, "username", None),
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    log_action(db, getattr(current_user, "username", None), "create", "treasury_transaction", row.id, row.transaction_code)
    db.commit()
    return {"message": "Treasury transaction created", "id": row.id}


@router.get("/summary")
def summary(db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    accounts = db.query(TreasuryAccount).all()
    transactions = db.query(TreasuryTransaction).all()
    return {
        "accounts_count": len(accounts),
        "transactions_count": len(transactions),
        "cashbox_count": sum(1 for a in accounts if a.account_type == "cashbox"),
        "bank_count": sum(1 for a in accounts if a.account_type == "bank"),
        "total_balance": round(sum(float(a.current_balance or 0) for a in accounts), 2),
        "cash_in_total": round(sum(float(t.amount or 0) for t in transactions if t.transaction_type == "cash_in"), 2),
        "cash_out_total": round(sum(float(t.amount or 0) for t in transactions if t.transaction_type == "cash_out"), 2),
        "transfer_total": round(sum(float(t.amount or 0) for t in transactions if t.transaction_type == "transfer"), 2),
    }
