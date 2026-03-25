from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from backend.database import get_db
from backend.dependencies import get_current_user
from backend.models import Account, JournalEntry, JournalLine, Purchase, Sale
from backend.schemas import AccountCreate

router = APIRouter(prefix="/accounting-engine", tags=["Accounting Engine"])


def get_or_create_defaults(db: Session):
    defaults = [
        ("1100", "Cash", "asset"),
        ("1200", "Accounts Receivable", "asset"),
        ("1300", "Inventory", "asset"),
        ("2100", "Accounts Payable", "liability"),
        ("4100", "Sales Revenue", "revenue"),
        ("5100", "Purchase Expense", "expense"),
    ]
    for code, name, typ in defaults:
        if not db.query(Account).filter(Account.code == code).first():
            db.add(Account(code=code, name=name, account_type=typ, is_active=True))
    db.commit()


@router.get("/accounts")
def list_accounts(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    get_or_create_defaults(db)
    rows = db.query(Account).order_by(Account.code.asc()).all()
    return [
        {
            "id": x.id,
            "code": x.code,
            "name": x.name,
            "account_type": x.account_type,
            "is_active": x.is_active,
        }
        for x in rows
    ]


@router.post("/accounts")
def create_account(
    data: AccountCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    exists = db.query(Account).filter(Account.code == data.code).first()
    if exists:
        raise HTTPException(status_code=400, detail="Account code already exists")
    row = Account(**data.model_dump())
    db.add(row)
    db.commit()
    db.refresh(row)
    return {"message": "Account created", "id": row.id}


@router.get("/journal-entries")
def list_journal_entries(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    entries = db.query(JournalEntry).order_by(JournalEntry.id.desc()).all()
    lines = db.query(JournalLine).all()
    by_entry = {}
    for line in lines:
        by_entry.setdefault(line.journal_entry_id, []).append(line)
    return [
        {
            "id": e.id,
            "reference_type": e.reference_type,
            "reference_id": e.reference_id,
            "description": e.description,
            "created_at": e.created_at.isoformat() if e.created_at else None,
            "lines": [
                {
                    "id": l.id,
                    "account_id": l.account_id,
                    "debit": l.debit,
                    "credit": l.credit,
                    "note": l.note,
                }
                for l in by_entry.get(e.id, [])
            ]
        }
        for e in entries
    ]


@router.get("/ledger")
def account_ledger(
    account_id: int | None = None,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    get_or_create_defaults(db)
    lines_q = db.query(JournalLine)
    if account_id:
        lines_q = lines_q.filter(JournalLine.account_id == account_id)
    rows = lines_q.order_by(JournalLine.id.desc()).all()
    accounts = {a.id: a for a in db.query(Account).all()}
    return [
        {
            "id": r.id,
            "account_id": r.account_id,
            "account_code": accounts[r.account_id].code if r.account_id in accounts else None,
            "account_name": accounts[r.account_id].name if r.account_id in accounts else None,
            "debit": r.debit,
            "credit": r.credit,
            "note": r.note,
        }
        for r in rows
    ]


@router.post("/post-sale/{sale_id}")
def post_sale(
    sale_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    get_or_create_defaults(db)
    sale = db.query(Sale).filter(Sale.id == sale_id).first()
    if not sale:
        raise HTTPException(status_code=404, detail="Sale not found")

    receivable = db.query(Account).filter(Account.code == "1200").first()
    revenue = db.query(Account).filter(Account.code == "4100").first()

    entry = JournalEntry(
        reference_type="sale",
        reference_id=sale.id,
        description=f"Posting for sale #{sale.id}",
    )
    db.add(entry)
    db.flush()

    db.add(JournalLine(journal_entry_id=entry.id, account_id=receivable.id, debit=float(sale.total_amount or 0), credit=0, note="Sale receivable"))
    db.add(JournalLine(journal_entry_id=entry.id, account_id=revenue.id, debit=0, credit=float(sale.total_amount or 0), note="Sales revenue"))

    db.commit()
    return {"message": "Sale posted", "journal_entry_id": entry.id}


@router.post("/post-purchase/{purchase_id}")
def post_purchase(
    purchase_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    get_or_create_defaults(db)
    purchase = db.query(Purchase).filter(Purchase.id == purchase_id).first()
    if not purchase:
        raise HTTPException(status_code=404, detail="Purchase not found")

    expense = db.query(Account).filter(Account.code == "5100").first()
    payable = db.query(Account).filter(Account.code == "2100").first()

    entry = JournalEntry(
        reference_type="purchase",
        reference_id=purchase.id,
        description=f"Posting for purchase #{purchase.id}",
    )
    db.add(entry)
    db.flush()

    db.add(JournalLine(journal_entry_id=entry.id, account_id=expense.id, debit=float(purchase.total_amount or 0), credit=0, note="Purchase expense"))
    db.add(JournalLine(journal_entry_id=entry.id, account_id=payable.id, debit=0, credit=float(purchase.total_amount or 0), note="Purchase payable"))

    db.commit()
    return {"message": "Purchase posted", "journal_entry_id": entry.id}


@router.get("/trial-balance")
def trial_balance(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    get_or_create_defaults(db)
    accounts = db.query(Account).order_by(Account.code.asc()).all()
    lines = db.query(JournalLine).all()
    totals = {}
    for line in lines:
        t = totals.setdefault(line.account_id, {"debit": 0.0, "credit": 0.0})
        t["debit"] += float(line.debit or 0)
        t["credit"] += float(line.credit or 0)

    rows = []
    total_debit = 0.0
    total_credit = 0.0
    for acc in accounts:
        debit = totals.get(acc.id, {}).get("debit", 0.0)
        credit = totals.get(acc.id, {}).get("credit", 0.0)
        total_debit += debit
        total_credit += credit
        rows.append({
            "account_id": acc.id,
            "code": acc.code,
            "name": acc.name,
            "type": acc.account_type,
            "debit": debit,
            "credit": credit,
            "balance": debit - credit,
        })

    return {
        "rows": rows,
        "total_debit": total_debit,
        "total_credit": total_credit,
        "balanced": round(total_debit, 2) == round(total_credit, 2),
    }
