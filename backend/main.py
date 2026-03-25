from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from backend.database import Base, engine
from backend.routes import (
    treasury,
    mobile_technician,
    approval_center,
    payables,
    inventory_valuation,
    system_health,
    permissions_matrix,
    migration_tools,
    executive_dashboard,
    delivery_dispatch,
    equipment_tracking,
    service_orders,
    purchase_agreements,
    crm_opportunities,
    sales_targets,
    returns_management,
    quality_control,
    smart_notifications,
    project_boards,
    cost_centers,
    budgeting,
    fleet_management,
    contracts_management,
    asset_maintenance,
    employee_training,
    recruitment_tracking,
    employee_evaluations,
    employee_documents,
    employee_advances,
    leave_requests,
    employee_attendance,
    payroll_processing,
    fixed_assets,
    document_messages,
    dashboard_designer,
    supplier_performance,
    customer_statements,
    cash_management,
    expense_requests,
    purchase_requests,
    service_tickets,
    warranty,
    delivery_notes,
    crm_followups,
    mobile_workspace,
    branch_kpis,
    approval_workflows,
    audit_compliance,
    document_numbering,
    report_builder,
    sales_pipeline,
    branch_performance,
    approval_engine,
    accounting_engine,
    credit_control,
    draft_purchase_orders,
    notifications,
    user_theme,
    scoped_actions,
    scoped_documents,
    scoped_exports,
    stock_actions,
    scope_enforcement,
    user_scope,
    permissions,
    scope_reports,
    scope,
    warehouse_assignment,
    stock_transfer,
    procurement,
    forecasting,
    audit,
    accounting,
    auth,
    backup,
    users,
    settings,
    product,
    warehouse,
    stock,
    customers,
    suppliers,
    sales,
    purchases,
    pdfs,
    operations,
    organization,
    reports,
    expenses,
    hr,
    excel,
    finance,
    integrations,
    ai_insights,
    auto_reorder,
    profit_intelligence,
    dashboard,
    search,
)
import backend.models

app = FastAPI(title="ERP System", version="0.12.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

Path("uploads").mkdir(exist_ok=True)
Path("uploads/products").mkdir(parents=True, exist_ok=True)
app.mount("/uploads", StaticFiles(directory="uploads"), name="uploads")

Base.metadata.create_all(bind=engine)

app.include_router(audit.router)
app.include_router(accounting.router)
app.include_router(accounting_engine.router)
app.include_router(approval_engine.router)
app.include_router(branch_performance.router)
app.include_router(sales_pipeline.router)
app.include_router(report_builder.router)
app.include_router(document_numbering.router)
app.include_router(audit_compliance.router)
app.include_router(approval_workflows.router)
app.include_router(branch_kpis.router)
app.include_router(mobile_workspace.router)
app.include_router(crm_followups.router)
app.include_router(delivery_notes.router)
app.include_router(auth.router)
app.include_router(backup.router)
app.include_router(users.router)
app.include_router(settings.router)
app.include_router(user_theme.router)
app.include_router(notifications.router)
app.include_router(product.router)
app.include_router(warehouse.router)
app.include_router(warehouse_assignment.router)
app.include_router(stock.router)
app.include_router(stock_actions.router)
app.include_router(stock_transfer.router)
app.include_router(customers.router)
app.include_router(credit_control.router)
app.include_router(suppliers.router)
app.include_router(sales.router)
app.include_router(purchases.router)
app.include_router(pdfs.router)
app.include_router(operations.router)
app.include_router(organization.router)
app.include_router(reports.router)
app.include_router(expenses.router)
app.include_router(hr.router)
app.include_router(excel.router)
app.include_router(finance.router)
app.include_router(integrations.router)
app.include_router(ai_insights.router)
app.include_router(auto_reorder.router)
app.include_router(profit_intelligence.router)
app.include_router(dashboard.router)
app.include_router(forecasting.router)
app.include_router(procurement.router)
app.include_router(draft_purchase_orders.router)
app.include_router(scope.router)
app.include_router(scope_reports.router)
app.include_router(permissions.router)
app.include_router(user_scope.router)
app.include_router(scope_enforcement.router)
app.include_router(scoped_exports.router)
app.include_router(scoped_documents.router)
app.include_router(scoped_actions.router)
app.include_router(search.router)


@app.get("/")
def home():
    return {"status": "ERP is running"}

app.include_router(warranty.router)
app.include_router(service_tickets.router)
app.include_router(purchase_requests.router)
app.include_router(expense_requests.router)
app.include_router(cash_management.router)
app.include_router(customer_statements.router)
app.include_router(supplier_performance.router)
app.include_router(dashboard_designer.router)
app.include_router(document_messages.router)
app.include_router(fixed_assets.router)
app.include_router(payroll_processing.router)
app.include_router(employee_attendance.router)
app.include_router(leave_requests.router)
app.include_router(employee_advances.router)
app.include_router(employee_documents.router)
app.include_router(employee_evaluations.router)
app.include_router(recruitment_tracking.router)
app.include_router(employee_training.router)
app.include_router(asset_maintenance.router)
app.include_router(contracts_management.router)
app.include_router(fleet_management.router)
app.include_router(budgeting.router)
app.include_router(cost_centers.router)
app.include_router(project_boards.router)
app.include_router(smart_notifications.router)
app.include_router(quality_control.router)
app.include_router(returns_management.router)
app.include_router(sales_targets.router)
app.include_router(crm_opportunities.router)
app.include_router(purchase_agreements.router)
app.include_router(service_orders.router)
app.include_router(equipment_tracking.router)
app.include_router(delivery_dispatch.router)
app.include_router(executive_dashboard.router)
app.include_router(migration_tools.router)
app.include_router(permissions_matrix.router)
app.include_router(system_health.router)
app.include_router(inventory_valuation.router)

from backend.routes import collections
app.include_router(collections.router)

app.include_router(payables.router)

app.include_router(approval_center.router)

app.include_router(mobile_technician.router)

from backend.routes import advanced_dashboard
app.include_router(advanced_dashboard.router)

app.include_router(treasury.router)

from backend.routes import reporting
app.include_router(reporting.router)

from backend.routes import automation_engine
app.include_router(automation_engine.router)

from backend.routes import tax
app.include_router(tax.router)

from backend.routes import financials
app.include_router(financials.router)
