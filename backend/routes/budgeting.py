from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from backend.audit import log_action
from backend.database import get_db
from backend.dependencies import get_current_user
from backend.models import BudgetPlan, Company, Branch, Sale, Purchase, Expense
from backend.schemas import BudgetPlanCreate

router = APIRouter(prefix="/budgeting", tags=["Budgeting"])


@router.get("/plans")
def list_plans(
    period_label: str | None = None,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    q = db.query(BudgetPlan)
    if period_label:
        q = q.filter(BudgetPlan.period_label == period_label)
    rows = q.order_by(BudgetPlan.id.desc()).all()
    return [
        {
            "id": r.id,
            "budget_code": r.budget_code,
            "budget_name": r.budget_name,
            "period_label": r.period_label,
            "company_id": r.company_id,
            "branch_id": r.branch_id,
            "revenue_target": float(r.revenue_target or 0),
            "expense_budget": float(r.expense_budget or 0),
            "profit_target": float(r.profit_target or 0),
            "notes": r.notes,
            "created_at": r.created_at.isoformat() if r.created_at else None,
        }
        for r in rows
    ]


@router.post("/plans")
def create_plan(
    data: BudgetPlanCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    if db.query(BudgetPlan).filter(BudgetPlan.budget_code == data.budget_code).first():
        raise HTTPException(status_code=400, detail="budget_code already exists")
    if data.company_id and not db.query(Company).filter(Company.id == data.company_id).first():
        raise HTTPException(status_code=404, detail="Company not found")
    if data.branch_id and not db.query(Branch).filter(Branch.id == data.branch_id).first():
        raise HTTPException(status_code=404, detail="Branch not found")

    row = BudgetPlan(
        budget_code=data.budget_code,
        budget_name=data.budget_name,
        period_label=data.period_label,
        company_id=data.company_id,
        branch_id=data.branch_id,
        revenue_target=float(data.revenue_target or 0),
        expense_budget=float(data.expense_budget or 0),
        profit_target=float(data.profit_target or 0),
        notes=data.notes,
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    log_action(db, getattr(current_user, "username", None), "create", "budget_plan", row.id, row.budget_code)
    db.commit()
    return {"message": "Budget plan created", "id": row.id}


@router.get("/summary")
def summary(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    plans = db.query(BudgetPlan).all()
    sales = db.query(Sale).all()
    purchases = db.query(Purchase).all()
    expenses = db.query(Expense).all()

    actual_revenue = sum(float(getattr(s, "total_amount", getattr(s, "total", 0)) or 0) for s in sales)
    actual_cost = sum(float(getattr(p, "total_amount", getattr(p, "total", 0)) or 0) for p in purchases)
    actual_expenses = sum(float(getattr(e, "amount", 0) or 0) for e in expenses)
    actual_profit = actual_revenue - actual_cost - actual_expenses

    revenue_target = sum(float(p.revenue_target or 0) for p in plans)
    expense_budget = sum(float(p.expense_budget or 0) for p in plans)
    profit_target = sum(float(p.profit_target or 0) for p in plans)

    return {
        "plans_count": len(plans),
        "revenue_target": round(revenue_target, 2),
        "expense_budget": round(expense_budget, 2),
        "profit_target": round(profit_target, 2),
        "actual_revenue": round(actual_revenue, 2),
        "actual_expenses": round(actual_expenses, 2),
        "actual_profit": round(actual_profit, 2),
        "revenue_variance": round(actual_revenue - revenue_target, 2),
        "expense_variance": round(actual_expenses - expense_budget, 2),
        "profit_variance": round(actual_profit - profit_target, 2),
    }
