from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from backend.database import get_db
from backend.models import Account, JournalEntry, JournalLine, Sale, Purchase, TreasuryTransaction

router = APIRouter(prefix="/accounting", tags=["Accounting"])


def _get_account_by_code(db: Session, code: str):
    return db.query(Account).filter(Account.code == code).first()


def _ensure_default_accounts(db: Session):
    defaults = [
        ("1100", "Cash", "asset"),
        ("1200", "Receivables", "asset"),
        ("1300", "Inventory", "asset"),
        ("2100", "Payables", "liability"),
        ("4100", "Sales Revenue", "revenue"),
        ("5100", "Purchase Cost", "expense"),
    ]
    created = 0
    for code, name, typ in defaults:
        if not _get_account_by_code(db, code):
            db.add(Account(code=code, name=name, type=typ))
            created += 1
    if created:
        db.commit()
    return {"created_accounts": created}


@router.post("/seed-default-accounts")
def seed_default_accounts(db: Session = Depends(get_db)):
    return _ensure_default_accounts(db)


@router.get("/accounts")
def accounts(db: Session = Depends(get_db)):
    return db.query(Account).all()


@router.post("/accounts")
def create_account(code: str, name: str, type: str, db: Session = Depends(get_db)):
    if db.query(Account).filter(Account.code == code).first():
        raise HTTPException(status_code=400, detail="Account code already exists")
    db.add(Account(code=code, name=name, type=type))
    db.commit()
    return {"ok": True}


@router.get("/journals")
def journals(db: Session = Depends(get_db)):
    entries = db.query(JournalEntry).all()
    lines = db.query(JournalLine).all()
    by_entry = {}
    for line in lines:
        by_entry.setdefault(line.entry_id, []).append(line)
    return [
        {
            "id": e.id,
            "description": e.description,
            "lines": [
                {
                    "account_id": l.account_id,
                    "debit": float(l.debit or 0),
                    "credit": float(l.credit or 0),
                }
                for l in by_entry.get(e.id, [])
            ]
        }
        for e in entries
    ]


@router.post("/journal")
def create_journal(description: str, lines: list, db: Session = Depends(get_db)):
    entry = JournalEntry(description=description)
    db.add(entry)
    db.commit()
    db.refresh(entry)
    for line in lines:
        db.add(JournalLine(
            entry_id=entry.id,
            account_id=line["account_id"],
            debit=float(line.get("debit", 0) or 0),
            credit=float(line.get("credit", 0) or 0),
        ))
    db.commit()
    return {"ok": True, "entry_id": entry.id}


@router.post("/post/sale/{sale_id}")
def post_sale(sale_id: int, db: Session = Depends(get_db)):
    _ensure_default_accounts(db)
    sale = db.query(Sale).filter(Sale.id == sale_id).first()
    if not sale:
        raise HTTPException(status_code=404, detail="Sale not found")

    receivables = _get_account_by_code(db, "1200")
    revenue = _get_account_by_code(db, "4100")
    amount = float(getattr(sale, "total_amount", getattr(sale, "total", 0)) or 0)

    entry = JournalEntry(description=f"Auto-post Sale #{sale_id}")
    db.add(entry)
    db.commit()
    db.refresh(entry)

    db.add(JournalLine(entry_id=entry.id, account_id=receivables.id, debit=amount, credit=0))
    db.add(JournalLine(entry_id=entry.id, account_id=revenue.id, debit=0, credit=amount))
    db.commit()
    return {"message": "Sale posted", "entry_id": entry.id}


@router.post("/post/purchase/{purchase_id}")
def post_purchase(purchase_id: int, db: Session = Depends(get_db)):
    _ensure_default_accounts(db)
    purchase = db.query(Purchase).filter(Purchase.id == purchase_id).first()
    if not purchase:
        raise HTTPException(status_code=404, detail="Purchase not found")

    inventory = _get_account_by_code(db, "1300")
    payables = _get_account_by_code(db, "2100")
    amount = float(getattr(purchase, "total_amount", getattr(purchase, "total", 0)) or 0)

    entry = JournalEntry(description=f"Auto-post Purchase #{purchase_id}")
    db.add(entry)
    db.commit()
    db.refresh(entry)

    db.add(JournalLine(entry_id=entry.id, account_id=inventory.id, debit=amount, credit=0))
    db.add(JournalLine(entry_id=entry.id, account_id=payables.id, debit=0, credit=amount))
    db.commit()
    return {"message": "Purchase posted", "entry_id": entry.id}


@router.post("/post/treasury/{transaction_id}")
def post_treasury(transaction_id: int, db: Session = Depends(get_db)):
    _ensure_default_accounts(db)
    tx = db.query(TreasuryTransaction).filter(TreasuryTransaction.id == transaction_id).first()
    if not tx:
        raise HTTPException(status_code=404, detail="Treasury transaction not found")

    cash = _get_account_by_code(db, "1100")
    payables = _get_account_by_code(db, "2100")
    receivables = _get_account_by_code(db, "1200")
    amount = float(getattr(tx, "amount", 0) or 0)

    entry = JournalEntry(description=f"Auto-post Treasury #{transaction_id}")
    db.add(entry)
    db.commit()
    db.refresh(entry)

    if tx.transaction_type == "cash_in":
        db.add(JournalLine(entry_id=entry.id, account_id=cash.id, debit=amount, credit=0))
        db.add(JournalLine(entry_id=entry.id, account_id=receivables.id, debit=0, credit=amount))
    elif tx.transaction_type == "cash_out":
        db.add(JournalLine(entry_id=entry.id, account_id=payables.id, debit=amount, credit=0))
        db.add(JournalLine(entry_id=entry.id, account_id=cash.id, debit=0, credit=amount))
    else:
        db.add(JournalLine(entry_id=entry.id, account_id=cash.id, debit=amount, credit=amount))
    db.commit()
    return {"message": "Treasury transaction posted", "entry_id": entry.id}


@router.get("/trial-balance")
def trial_balance(db: Session = Depends(get_db)):
    lines = db.query(JournalLine).all()
    res = {}
    for l in lines:
        res.setdefault(l.account_id, {"debit": 0.0, "credit": 0.0})
        res[l.account_id]["debit"] += float(l.debit or 0)
        res[l.account_id]["credit"] += float(l.credit or 0)
    return res
