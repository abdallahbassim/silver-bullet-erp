from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from backend.audit import log_action
from backend.database import get_db
from backend.dependencies import get_current_user
from backend.models import Branch, CashAccount, CashTransaction, Company
from backend.schemas import CashAccountCreate, CashTransactionCreate, CashTransferCreate

router = APIRouter(prefix="/cash-management", tags=["Cash Management"])


@router.get("/accounts")
def list_cash_accounts(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    rows = db.query(CashAccount).order_by(CashAccount.id.desc()).all()
    return [
        {
            "id": r.id,
            "name": r.name,
            "account_type": r.account_type,
            "company_id": r.company_id,
            "branch_id": r.branch_id,
            "current_balance": float(r.current_balance or 0),
            "is_active": r.is_active,
            "created_at": r.created_at.isoformat() if r.created_at else None,
        }
        for r in rows
    ]


@router.post("/accounts")
def create_cash_account(
    data: CashAccountCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    if data.company_id and not db.query(Company).filter(Company.id == data.company_id).first():
        raise HTTPException(status_code=404, detail="Company not found")
    if data.branch_id and not db.query(Branch).filter(Branch.id == data.branch_id).first():
        raise HTTPException(status_code=404, detail="Branch not found")

    row = CashAccount(**data.model_dump())
    db.add(row)
    db.commit()
    db.refresh(row)
    log_action(db, getattr(current_user, "username", None), "create", "cash_account", row.id, row.account_type)
    db.commit()
    return {"message": "Cash account created", "id": row.id}


@router.get("/transactions")
def list_cash_transactions(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    rows = db.query(CashTransaction).order_by(CashTransaction.id.desc()).all()
    return [
        {
            "id": r.id,
            "cash_account_id": r.cash_account_id,
            "transaction_type": r.transaction_type,
            "amount": float(r.amount or 0),
            "reference_type": r.reference_type,
            "reference_id": r.reference_id,
            "notes": r.notes,
            "created_at": r.created_at.isoformat() if r.created_at else None,
        }
        for r in rows
    ]


@router.post("/transactions")
def create_cash_transaction(
    data: CashTransactionCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    if float(data.amount or 0) <= 0:
        raise HTTPException(status_code=400, detail="amount must be greater than 0")

    account = db.query(CashAccount).filter(CashAccount.id == data.cash_account_id).first()
    if not account:
        raise HTTPException(status_code=404, detail="Cash account not found")

    tx = CashTransaction(**data.model_dump())
    db.add(tx)

    if data.transaction_type in {"receipt", "transfer_in"}:
        account.current_balance = float(account.current_balance or 0) + float(data.amount)
    elif data.transaction_type in {"payment", "transfer_out"}:
        if float(account.current_balance or 0) < float(data.amount):
            raise HTTPException(status_code=400, detail="Not enough balance")
        account.current_balance = float(account.current_balance or 0) - float(data.amount)
    else:
        raise HTTPException(status_code=400, detail="Invalid transaction_type")

    db.commit()
    db.refresh(tx)
    log_action(db, getattr(current_user, "username", None), "create", "cash_transaction", tx.id, tx.transaction_type)
    db.commit()
    return {"message": "Cash transaction created", "id": tx.id}


@router.post("/transfer")
def transfer_between_accounts(
    data: CashTransferCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    if data.from_account_id == data.to_account_id:
        raise HTTPException(status_code=400, detail="Accounts must be different")
    if float(data.amount or 0) <= 0:
        raise HTTPException(status_code=400, detail="amount must be greater than 0")

    from_acc = db.query(CashAccount).filter(CashAccount.id == data.from_account_id).first()
    to_acc = db.query(CashAccount).filter(CashAccount.id == data.to_account_id).first()
    if not from_acc or not to_acc:
        raise HTTPException(status_code=404, detail="One or both accounts not found")
    if float(from_acc.current_balance or 0) < float(data.amount):
        raise HTTPException(status_code=400, detail="Not enough balance in source account")

    from_acc.current_balance = float(from_acc.current_balance or 0) - float(data.amount)
    to_acc.current_balance = float(to_acc.current_balance or 0) + float(data.amount)

    tx_out = CashTransaction(
        cash_account_id=from_acc.id,
        transaction_type="transfer_out",
        amount=float(data.amount),
        reference_type="cash_transfer",
        reference_id=to_acc.id,
        notes=data.notes,
    )
    tx_in = CashTransaction(
        cash_account_id=to_acc.id,
        transaction_type="transfer_in",
        amount=float(data.amount),
        reference_type="cash_transfer",
        reference_id=from_acc.id,
        notes=data.notes,
    )
    db.add(tx_out)
    db.add(tx_in)
    db.commit()

    log_action(db, getattr(current_user, "username", None), "transfer", "cash_account", from_acc.id, f"to={to_acc.id}, amount={data.amount}")
    db.commit()
    return {"message": "Transfer completed", "from_account_id": from_acc.id, "to_account_id": to_acc.id}


@router.get("/summary")
def cash_summary(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    accounts = db.query(CashAccount).all()
    txs = db.query(CashTransaction).all()
    return {
        "accounts_count": len(accounts),
        "cash_accounts": sum(1 for a in accounts if a.account_type == "cash"),
        "bank_accounts": sum(1 for a in accounts if a.account_type == "bank"),
        "total_balance": sum(float(a.current_balance or 0) for a in accounts),
        "receipts_total": sum(float(t.amount or 0) for t in txs if t.transaction_type in {"receipt", "transfer_in"}),
        "payments_total": sum(float(t.amount or 0) for t in txs if t.transaction_type in {"payment", "transfer_out"}),
    }
