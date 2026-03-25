from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from backend.audit import log_action
from backend.database import get_db
from backend.dependencies import get_current_user
from backend.models import AutomationExecutionLog, AutomationRule, Lead, Product, Sale
from backend.schemas import AutomationRuleCreate, AutomationRuleUpdate

router = APIRouter(prefix="/automation-engine", tags=["Automation Engine"])


@router.get("/rules")
def list_rules(active_only: bool = False, db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    q = db.query(AutomationRule)
    if active_only:
        q = q.filter(AutomationRule.is_active == True)
    rows = q.order_by(AutomationRule.id.desc()).all()
    return [{
        "id": r.id,
        "rule_code": r.rule_code,
        "rule_name": r.rule_name,
        "trigger_type": r.trigger_type,
        "action_type": r.action_type,
        "is_active": r.is_active,
        "notes": r.notes,
        "created_at": r.created_at.isoformat() if r.created_at else None,
    } for r in rows]


@router.post("/rules")
def create_rule(data: AutomationRuleCreate, db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    if db.query(AutomationRule).filter(AutomationRule.rule_code == data.rule_code).first():
        raise HTTPException(status_code=400, detail="rule_code already exists")
    row = AutomationRule(
        rule_code=data.rule_code,
        rule_name=data.rule_name,
        trigger_type=data.trigger_type,
        action_type=data.action_type,
        is_active=True,
        notes=data.notes,
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    log_action(db, getattr(current_user, "username", None), "create", "automation_rule", row.id, row.rule_code)
    db.commit()
    return {"message": "Automation rule created", "id": row.id}


@router.post("/rules/{rule_id}/update")
def update_rule(rule_id: int, data: AutomationRuleUpdate, db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    row = db.query(AutomationRule).filter(AutomationRule.id == rule_id).first()
    if not row:
        raise HTTPException(status_code=404, detail="Automation rule not found")
    payload = data.model_dump(exclude_unset=True)
    for key, value in payload.items():
        setattr(row, key, value)
    db.commit()
    log_action(db, getattr(current_user, "username", None), "update", "automation_rule", row.id, row.rule_code)
    db.commit()
    return {"message": "Automation rule updated", "id": row.id}


def _log_exec(db, rule_id, reference_type, reference_id, status, message):
    db.add(AutomationExecutionLog(
        rule_id=rule_id,
        reference_type=reference_type,
        reference_id=reference_id,
        status=status,
        message=message,
    ))


@router.post("/run")
def run_engine(db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    rules = db.query(AutomationRule).filter(AutomationRule.is_active == True).all()
    executed = 0

    for rule in rules:
        if rule.trigger_type == "low_stock":
            for p in db.query(Product).all():
                min_qty = float(getattr(p, "reorder_min_qty", 0) or 0)
                qty = float(getattr(p, "quantity", 0) or 0)
                if min_qty > 0 and qty <= min_qty:
                    _log_exec(db, rule.id, "product", p.id, "success", f"Matched low stock for product {p.id}")
                    executed += 1

        elif rule.trigger_type == "overdue_receivable":
            for s in db.query(Sale).all():
                total = float(getattr(s, "total_amount", getattr(s, "total", 0)) or 0)
                paid = float(getattr(s, "paid_amount", 0) or 0)
                if total > paid:
                    _log_exec(db, rule.id, "sale", s.id, "success", f"Outstanding balance {round(total-paid,2)}")
                    executed += 1

        elif rule.trigger_type == "lead_won":
            for lead in db.query(Lead).all():
                if getattr(lead, "status", "") == "won":
                    _log_exec(db, rule.id, "lead", lead.id, "success", f"Won lead {lead.lead_code}")
                    executed += 1

    db.commit()
    return {"message": "Automation engine executed", "executions": executed}


@router.get("/logs")
def list_logs(db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    rows = db.query(AutomationExecutionLog).order_by(AutomationExecutionLog.id.desc()).all()
    return [{
        "id": r.id,
        "rule_id": r.rule_id,
        "reference_type": r.reference_type,
        "reference_id": r.reference_id,
        "status": r.status,
        "message": r.message,
        "created_at": r.created_at.isoformat() if r.created_at else None,
    } for r in rows]


@router.get("/summary")
def summary(db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    rules = db.query(AutomationRule).all()
    logs = db.query(AutomationExecutionLog).all()
    return {
        "rules_count": len(rules),
        "active_rules_count": sum(1 for r in rules if r.is_active),
        "logs_count": len(logs),
        "success_count": sum(1 for l in logs if l.status == "success"),
        "failed_count": sum(1 for l in logs if l.status == "failed"),
        "skipped_count": sum(1 for l in logs if l.status == "skipped"),
    }
