from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from backend.database import get_db
from backend.models import Account, JournalLine

router = APIRouter(prefix="/financials", tags=["Financials"])

@router.get("/income-statement")
def income_statement(db: Session = Depends(get_db)):
    lines = db.query(JournalLine).all()
    revenue = 0
    expense = 0

    for l in lines:
        acc = db.query(Account).get(l.account_id)
        if not acc: continue
        if acc.type == "revenue":
            revenue += float(l.credit or 0) - float(l.debit or 0)
        elif acc.type == "expense":
            expense += float(l.debit or 0) - float(l.credit or 0)

    return {
        "revenue": revenue,
        "expense": expense,
        "profit": revenue - expense
    }


@router.get("/balance-sheet")
def balance_sheet(db: Session = Depends(get_db)):
    lines = db.query(JournalLine).all()
    assets = 0
    liabilities = 0

    for l in lines:
        acc = db.query(Account).get(l.account_id)
        if not acc: continue

        if acc.type == "asset":
            assets += float(l.debit or 0) - float(l.credit or 0)
        elif acc.type == "liability":
            liabilities += float(l.credit or 0) - float(l.debit or 0)

    return {
        "assets": assets,
        "liabilities": liabilities,
        "equity": assets - liabilities
    }
