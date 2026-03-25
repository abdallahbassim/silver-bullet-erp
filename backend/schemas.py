from pydantic import BaseModel, Field
from datetime import datetime


class ProductCreate(BaseModel):
    part_number: str
    name: str
    machine_model: str | None = None
    purchase_price: float | None = None
    sale_price: float | None = None
    barcode: str | None = None
    qr_code: str | None = None


class ProductResponse(ProductCreate):
    id: int
    image_path: str | None = None
    reorder_min_qty: int = 10
    reorder_target_qty: int = 20
    preferred_supplier_id: int | None = None

    class Config:
        from_attributes = True


class WarehouseCreate(BaseModel):
    name: str
    location: str


class WarehouseResponse(WarehouseCreate):
    id: int

    class Config:
        from_attributes = True


class StockCreate(BaseModel):
    product_id: int
    warehouse_id: int
    quantity: int = Field(gt=0)


class StockTransfer(BaseModel):
    from_warehouse: int
    to_warehouse: int
    product_id: int
    quantity: int = Field(gt=0)


class StockResponse(BaseModel):
    id: int
    product_id: int
    warehouse_id: int
    quantity: int

    class Config:
        from_attributes = True


class RoleCreate(BaseModel):
    name: str


class RoleResponse(RoleCreate):
    id: int

    class Config:
        from_attributes = True


class UserCreate(BaseModel):
    username: str
    full_name: str
    password: str
    role_id: int
    preferred_language: str = "en"


class UserResponse(BaseModel):
    id: int
    username: str
    full_name: str
    role_id: int
    is_active: bool
    preferred_language: str

    class Config:
        from_attributes = True


class LoginRequest(BaseModel):
    username: str
    password: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"


class CompanySettingCreate(BaseModel):
    company_name_en: str
    company_name_ar: str
    default_language: str = "en"
    currency_code: str = "EGP"
    timezone: str = "Africa/Cairo"
    invoice_primary_color: str = "#111827"
    invoice_secondary_color: str = "#6b7280"
    invoice_footer_text: str | None = None


class CompanySettingResponse(CompanySettingCreate):
    id: int
    logo_path: str | None = None

    class Config:
        from_attributes = True


class CustomerCreate(BaseModel):
    name: str
    phone: str | None = None
    email: str | None = None
    address: str | None = None


class CustomerResponse(CustomerCreate):
    id: int
    balance: float

    class Config:
        from_attributes = True


class SupplierCreate(BaseModel):
    name: str
    phone: str | None = None
    email: str | None = None
    address: str | None = None


class SupplierResponse(SupplierCreate):
    id: int
    balance: float

    class Config:
        from_attributes = True


class SaleItemCreate(BaseModel):
    product_id: int
    quantity: int = Field(gt=0)
    unit_price: float = Field(gt=0)


class SaleCreate(BaseModel):
    customer_id: int
    warehouse_id: int
    paid_amount: float = 0
    items: list[SaleItemCreate]


class SaleItemResponse(BaseModel):
    id: int
    product_id: int
    quantity: int
    unit_price: float
    line_total: float

    class Config:
        from_attributes = True


class SaleResponse(BaseModel):
    id: int
    customer_id: int
    warehouse_id: int
    total_amount: float
    paid_amount: float
    payment_status: str
    created_at: datetime
    items: list[SaleItemResponse]

    class Config:
        from_attributes = True


class PurchaseItemCreate(BaseModel):
    product_id: int
    quantity: int = Field(gt=0)
    unit_price: float = Field(gt=0)


class PurchaseCreate(BaseModel):
    supplier_id: int
    warehouse_id: int
    paid_amount: float = 0
    items: list[PurchaseItemCreate]


class PurchaseItemResponse(BaseModel):
    id: int
    product_id: int
    quantity: int
    unit_price: float
    line_total: float

    class Config:
        from_attributes = True


class PurchaseResponse(BaseModel):
    id: int
    supplier_id: int
    warehouse_id: int
    total_amount: float
    paid_amount: float
    payment_status: str
    created_at: datetime
    items: list[PurchaseItemResponse]

    class Config:
        from_attributes = True


class ExpenseCreate(BaseModel):
    category: str
    description: str | None = None
    amount: float = Field(gt=0)
    location: str | None = None


class ExpenseResponse(ExpenseCreate):
    id: int
    expense_date: datetime

    class Config:
        from_attributes = True


class EmployeeCreate(BaseModel):
    full_name: str
    job_title: str
    department: str | None = None
    branch: str | None = None
    base_salary: float = Field(gt=0)
    phone: str | None = None


class EmployeeResponse(EmployeeCreate):
    id: int
    is_active: bool

    class Config:
        from_attributes = True


class PayrollCreate(BaseModel):
    employee_id: int
    payroll_month: str
    bonus: float = 0
    deduction: float = 0


class PayrollResponse(BaseModel):
    id: int
    employee_id: int
    payroll_month: str
    base_salary: float
    bonus: float
    deduction: float
    net_salary: float
    created_at: datetime

    class Config:
        from_attributes = True


class StockMovementResponse(BaseModel):
    id: int
    product_id: int
    warehouse_id: int
    movement_type: str
    quantity: int
    reference_type: str | None = None
    reference_id: int | None = None
    note: str | None = None
    created_at: datetime

    class Config:
        from_attributes = True


class CustomerPaymentCreate(BaseModel):
    customer_id: int
    sale_id: int | None = None
    amount: float = Field(gt=0)
    note: str | None = None


class CustomerPaymentResponse(BaseModel):
    id: int
    customer_id: int
    sale_id: int | None = None
    amount: float
    note: str | None = None
    created_at: datetime

    class Config:
        from_attributes = True


class SupplierPaymentCreate(BaseModel):
    supplier_id: int
    purchase_id: int | None = None
    amount: float = Field(gt=0)
    note: str | None = None


class SupplierPaymentResponse(BaseModel):
    id: int
    supplier_id: int
    purchase_id: int | None = None
    amount: float
    note: str | None = None
    created_at: datetime

    class Config:
        from_attributes = True


class AuditLogResponse(BaseModel):
    id: int
    username: str | None = None
    action: str
    entity_type: str
    entity_id: int | None = None
    details: str | None = None
    created_at: datetime

    class Config:
        from_attributes = True


class AccountCreate(BaseModel):
    code: str
    name: str
    account_type: str
    parent_id: int | None = None
    is_active: bool = True


class AccountResponse(AccountCreate):
    id: int

    class Config:
        from_attributes = True


class JournalLineCreate(BaseModel):
    account_id: int
    debit: float = 0
    credit: float = 0
    note: str | None = None


class JournalEntryCreate(BaseModel):
    description: str | None = None
    reference_type: str | None = None
    reference_id: int | None = None
    lines: list[JournalLineCreate]


class JournalLineResponse(BaseModel):
    id: int
    account_id: int
    debit: float
    credit: float
    note: str | None = None

    class Config:
        from_attributes = True


class JournalEntryResponse(BaseModel):
    id: int
    entry_date: datetime
    description: str | None = None
    reference_type: str | None = None
    reference_id: int | None = None
    created_by: str | None = None
    total_debit: float
    total_credit: float
    lines: list[JournalLineResponse]

    class Config:
        from_attributes = True


class AttendanceCreate(BaseModel):
    employee_id: int
    attendance_date: str | None = None
    check_in: str | None = None
    check_out: str | None = None
    status: str = "present"
    overtime_hours: float = 0
    note: str | None = None


class AttendanceResponse(BaseModel):
    id: int
    employee_id: int
    attendance_date: datetime
    check_in: str | None = None
    check_out: str | None = None
    status: str
    overtime_hours: float
    note: str | None = None

    class Config:
        from_attributes = True


class LeaveRequestCreate(BaseModel):
    employee_id: int
    leave_type: str
    start_date: str
    end_date: str
    reason: str | None = None


class LeaveRequestUpdate(BaseModel):
    status: str


class LeaveRequestResponse(BaseModel):
    id: int
    employee_id: int
    leave_type: str
    start_date: str
    end_date: str
    reason: str | None = None
    status: str

    class Config:
        from_attributes = True


class TaskItemCreate(BaseModel):
    title: str
    description: str | None = None
    assigned_employee_id: int | None = None
    priority: str = "medium"
    status: str = "open"
    due_date: str | None = None


class TaskItemUpdate(BaseModel):
    title: str | None = None
    description: str | None = None
    assigned_employee_id: int | None = None
    priority: str | None = None
    status: str | None = None
    due_date: str | None = None


class TaskItemResponse(BaseModel):
    id: int
    title: str
    description: str | None = None
    assigned_employee_id: int | None = None
    priority: str
    status: str
    due_date: str | None = None
    created_at: datetime

    class Config:
        from_attributes = True


class CompanyCreate(BaseModel):
    name: str
    code: str
    is_active: bool = True


class CompanyResponse(CompanyCreate):
    id: int

    class Config:
        from_attributes = True


class BranchCreate(BaseModel):
    company_id: int
    name: str
    code: str
    address: str | None = None
    is_active: bool = True


class BranchResponse(BranchCreate):
    id: int

    class Config:
        from_attributes = True


class TransferRequestCreate(BaseModel):
    product_id: int
    from_warehouse_id: int
    to_warehouse_id: int
    quantity: int
    note: str | None = None


class TransferRequestStatusUpdate(BaseModel):
    status: str


class TransferRequestResponse(BaseModel):
    id: int
    product_id: int
    from_warehouse_id: int
    to_warehouse_id: int
    quantity: int
    status: str
    note: str | None = None
    created_at: datetime

    class Config:
        from_attributes = True


class UserScopeCreate(BaseModel):
    user_id: int
    company_id: int | None = None
    branch_id: int | None = None
    warehouse_id: int | None = None
    can_approve_transfers: bool = False
    can_manage_scope: bool = False


class UserScopeResponse(BaseModel):
    id: int
    user_id: int
    company_id: int | None = None
    branch_id: int | None = None
    warehouse_id: int | None = None
    can_approve_transfers: bool
    can_manage_scope: bool

    class Config:
        from_attributes = True


class UserThemeSave(BaseModel):
    theme_mode: str = "light"
    active_preset: str | None = None
    theme_data: dict


class UserThemeResponse(BaseModel):
    id: int | None = None
    user_id: int
    theme_mode: str
    active_preset: str | None = None
    theme_data: dict

    class Config:
        from_attributes = True


class NotificationResponse(BaseModel):
    id: int
    user_id: int
    title: str
    message: str
    category: str | None = None
    is_read: bool
    created_at: datetime

    class Config:
        from_attributes = True


class DraftPurchaseOrderItemCreate(BaseModel):
    product_id: int
    quantity: int
    estimated_unit_cost: float = 0


class DraftPurchaseOrderCreate(BaseModel):
    supplier_id: int | None = None
    warehouse_id: int | None = None
    notes: str | None = None
    items: list[DraftPurchaseOrderItemCreate] = []


class DraftPurchaseOrderItemResponse(BaseModel):
    id: int
    product_id: int
    quantity: int
    estimated_unit_cost: float
    estimated_total_cost: float

    class Config:
        from_attributes = True


class DraftPurchaseOrderResponse(BaseModel):
    id: int
    supplier_id: int | None = None
    warehouse_id: int | None = None
    status: str
    notes: str | None = None
    total_estimated_cost: float
    created_at: datetime

    class Config:
        from_attributes = True


class CreditApprovalRequest(BaseModel):
    customer_id: int
    requested_total: float
    notes: str | None = None


class CreditApprovalResponse(BaseModel):
    allowed: bool
    customer_id: int
    current_balance: float
    credit_limit: float
    requested_total: float
    would_be_balance: float
    requires_approval: bool
    message: str


class ApprovalRequestCreate(BaseModel):
    approval_type: str
    reference_type: str | None = None
    reference_id: int | None = None
    title: str | None = None
    notes: str | None = None
    level_required: int = 1


class ApprovalDecision(BaseModel):
    notes: str | None = None


class ApprovalRequestResponse(BaseModel):
    id: int
    approval_type: str
    reference_type: str | None = None
    reference_id: int | None = None
    requested_by_user_id: int | None = None
    approved_by_user_id: int | None = None
    status: str
    level_required: int
    current_level: int
    title: str | None = None
    notes: str | None = None
    created_at: datetime
    approved_at: datetime | None = None

    class Config:
        from_attributes = True


class QuotationItemCreate(BaseModel):
    product_id: int
    quantity: int
    unit_price: float


class QuotationCreate(BaseModel):
    customer_id: int
    warehouse_id: int | None = None
    notes: str | None = None
    items: list[QuotationItemCreate] = []


class SalesOrderCreate(BaseModel):
    customer_id: int
    warehouse_id: int | None = None
    quotation_id: int | None = None
    notes: str | None = None
    items: list[QuotationItemCreate] = []


class ReportTemplateCreate(BaseModel):
    name: str
    report_type: str
    columns_json: list[str] = []
    filters_json: dict = {}


class ReportRunRequest(BaseModel):
    report_type: str
    columns: list[str] = []
    filters: dict = {}


class DocumentSequenceCreate(BaseModel):
    document_type: str
    prefix: str = ""
    next_number: int = 1
    padding: int = 4
    company_id: int | None = None
    branch_id: int | None = None
    reset_rule: str = "never"


class DocumentNumberPreviewRequest(BaseModel):
    document_type: str
    company_id: int | None = None
    branch_id: int | None = None


class ApprovalWorkflowRuleCreate(BaseModel):
    workflow_type: str
    name: str
    min_amount: float = 0
    max_amount: float | None = None
    required_levels: int = 1
    allowed_role: str | None = None
    is_active: bool = True
    notes: str | None = None


class ApprovalWorkflowPreviewRequest(BaseModel):
    workflow_type: str
    amount: float = 0


class CustomerFollowUpCreate(BaseModel):
    customer_id: int
    title: str
    note: str | None = None
    status: str = "open"
    priority: str = "normal"
    followup_date: datetime | None = None


class CustomerFollowUpUpdate(BaseModel):
    title: str | None = None
    note: str | None = None
    status: str | None = None
    priority: str | None = None
    followup_date: datetime | None = None


class DeliveryNoteItemCreate(BaseModel):
    product_id: int
    quantity: int


class DeliveryNoteCreate(BaseModel):
    sales_order_id: int | None = None
    sale_id: int | None = None
    customer_id: int
    warehouse_id: int | None = None
    driver_name: str | None = None
    vehicle_info: str | None = None
    address: str | None = None
    notes: str | None = None
    items: list[DeliveryNoteItemCreate] = []


class DeliveryNoteUpdate(BaseModel):
    status: str | None = None
    driver_name: str | None = None
    vehicle_info: str | None = None
    address: str | None = None
    notes: str | None = None


class WarrantyCreate(BaseModel):
    sale_id: int
    product_id: int
    customer_id: int
    end_date: datetime | None = None
    notes: str | None = None


class ServiceTicketPartCreate(BaseModel):
    product_id: int
    warehouse_id: int | None = None
    quantity: int


class ServiceTicketCreate(BaseModel):
    customer_id: int
    warranty_id: int | None = None
    title: str
    issue_description: str | None = None
    priority: str = "normal"
    technician_name: str | None = None
    parts: list[ServiceTicketPartCreate] = []


class ServiceTicketUpdate(BaseModel):
    title: str | None = None
    issue_description: str | None = None
    status: str | None = None
    priority: str | None = None
    technician_name: str | None = None


class PurchaseRequestItemCreate(BaseModel):
    product_id: int
    quantity: int
    estimated_unit_cost: float = 0


class PurchaseRequestCreate(BaseModel):
    supplier_id: int | None = None
    warehouse_id: int | None = None
    notes: str | None = None
    items: list[PurchaseRequestItemCreate] = []


class ExpenseRequestCreate(BaseModel):
    company_id: int | None = None
    branch_id: int | None = None
    warehouse_id: int | None = None
    title: str
    category: str | None = None
    amount: float
    receipt_path: str | None = None
    notes: str | None = None


class ExpenseRequestUpdate(BaseModel):
    title: str | None = None
    category: str | None = None
    amount: float | None = None
    receipt_path: str | None = None
    notes: str | None = None
    status: str | None = None


class CashAccountCreate(BaseModel):
    name: str
    account_type: str = "cash"
    company_id: int | None = None
    branch_id: int | None = None
    current_balance: float = 0
    is_active: bool = True


class CashTransactionCreate(BaseModel):
    cash_account_id: int
    transaction_type: str
    amount: float
    reference_type: str | None = None
    reference_id: int | None = None
    notes: str | None = None


class CashTransferCreate(BaseModel):
    from_account_id: int
    to_account_id: int
    amount: float
    notes: str | None = None


class SupplierPriceHistoryCreate(BaseModel):
    supplier_id: int
    product_id: int
    unit_price: float
    lead_time_days: int = 0
    notes: str | None = None


class DashboardLayoutCreate(BaseModel):
    name: str
    widgets_json: list = []
    is_default: bool = False


class DashboardLayoutUpdate(BaseModel):
    name: str | None = None
    widgets_json: list | None = None
    is_default: bool | None = None


class DocumentMessageCreate(BaseModel):
    channel: str
    recipient: str
    document_type: str
    document_id: int
    subject: str | None = None
    message: str | None = None


class FixedAssetCreate(BaseModel):
    name: str
    asset_code: str
    company_id: int | None = None
    branch_id: int | None = None
    purchase_date: datetime | None = None
    purchase_cost: float
    salvage_value: float = 0
    useful_life_months: int = 12
    depreciation_method: str = "straight_line"
    notes: str | None = None


class FixedAssetUpdate(BaseModel):
    name: str | None = None
    status: str | None = None
    notes: str | None = None


class PayrollSlipCreate(BaseModel):
    employee_name: str
    basic_salary: float
    allowances: float = 0
    deductions: float = 0


class PayrollRunCreate(BaseModel):
    period_label: str
    company_id: int | None = None
    branch_id: int | None = None
    notes: str | None = None
    slips: list[PayrollSlipCreate] = []


class EmployeeMasterCreate(BaseModel):
    employee_code: str
    full_name: str
    company_id: int | None = None
    branch_id: int | None = None
    department: str | None = None
    job_title: str | None = None
    mobile: str | None = None
    email: str | None = None
    hire_date: datetime | None = None
    basic_salary: float = 0
    notes: str | None = None


class EmployeeAttendanceCreate(BaseModel):
    employee_id: int
    attendance_date: datetime
    check_in: str | None = None
    check_out: str | None = None
    status: str = "present"
    notes: str | None = None


class EmployeeAdvanceCreate(BaseModel):
    employee_id: int
    advance_type: str = "advance"
    amount: float
    installment_count: int = 1
    start_period: str | None = None
    notes: str | None = None


class EmployeeAdvanceUpdate(BaseModel):
    notes: str | None = None
    status: str | None = None


class EmployeeDocumentCreate(BaseModel):
    employee_id: int
    document_type: str
    title: str
    file_path: str | None = None
    expiry_date: datetime | None = None
    notes: str | None = None


class EmployeeDocumentUpdate(BaseModel):
    title: str | None = None
    file_path: str | None = None
    expiry_date: datetime | None = None
    status: str | None = None
    notes: str | None = None


class EmployeeEvaluationCreate(BaseModel):
    employee_id: int
    reviewer_name: str
    review_period: str
    punctuality_score: float = 0
    productivity_score: float = 0
    teamwork_score: float = 0
    behavior_score: float = 0
    recommendation: str | None = None
    notes: str | None = None


class EmployeeEvaluationUpdate(BaseModel):
    reviewer_name: str | None = None
    review_period: str | None = None
    punctuality_score: float | None = None
    productivity_score: float | None = None
    teamwork_score: float | None = None
    behavior_score: float | None = None
    recommendation: str | None = None
    notes: str | None = None
    status: str | None = None


class JobOpeningCreate(BaseModel):
    title: str
    department: str | None = None
    company_id: int | None = None
    branch_id: int | None = None
    openings_count: int = 1
    description: str | None = None


class ApplicantTrackingCreate(BaseModel):
    job_opening_id: int
    full_name: str
    mobile: str | None = None
    email: str | None = None
    cv_path: str | None = None
    current_stage: str = "applied"
    rating: float = 0
    notes: str | None = None


class ApplicantTrackingUpdate(BaseModel):
    current_stage: str | None = None
    rating: float | None = None
    notes: str | None = None


class EmployeeTrainingCreate(BaseModel):
    employee_id: int
    training_title: str
    provider: str | None = None
    training_type: str | None = None
    start_date: datetime | None = None
    end_date: datetime | None = None
    status: str = "planned"
    score: float = 0
    certificate_path: str | None = None
    notes: str | None = None


class EmployeeTrainingUpdate(BaseModel):
    provider: str | None = None
    training_type: str | None = None
    start_date: datetime | None = None
    end_date: datetime | None = None
    status: str | None = None
    score: float | None = None
    certificate_path: str | None = None
    notes: str | None = None


class AssetMaintenancePlanCreate(BaseModel):
    asset_name: str
    fixed_asset_id: int | None = None
    company_id: int | None = None
    branch_id: int | None = None
    maintenance_type: str
    frequency_days: int = 30
    next_due_date: datetime | None = None
    assigned_to: str | None = None
    notes: str | None = None


class AssetMaintenanceLogCreate(BaseModel):
    maintenance_plan_id: int
    performed_date: datetime
    technician_name: str | None = None
    cost: float = 0
    result_status: str = "done"
    notes: str | None = None
    next_due_date: datetime | None = None


class ContractRecordCreate(BaseModel):
    contract_type: str
    related_id: int | None = None
    contract_number: str
    title: str
    start_date: datetime | None = None
    end_date: datetime | None = None
    value_amount: float = 0
    renewal_reminder_days: int = 30
    file_path: str | None = None
    notes: str | None = None


class ContractRecordUpdate(BaseModel):
    title: str | None = None
    start_date: datetime | None = None
    end_date: datetime | None = None
    value_amount: float | None = None
    status: str | None = None
    renewal_reminder_days: int | None = None
    file_path: str | None = None
    notes: str | None = None


class FleetVehicleCreate(BaseModel):
    vehicle_code: str
    plate_number: str
    model_name: str | None = None
    vehicle_type: str | None = None
    company_id: int | None = None
    branch_id: int | None = None
    assigned_driver: str | None = None
    odometer_km: float = 0
    insurance_expiry: datetime | None = None
    license_expiry: datetime | None = None
    notes: str | None = None


class FleetVehicleUpdate(BaseModel):
    assigned_driver: str | None = None
    status: str | None = None
    odometer_km: float | None = None
    insurance_expiry: datetime | None = None
    license_expiry: datetime | None = None
    notes: str | None = None


class FleetFuelLogCreate(BaseModel):
    vehicle_id: int
    log_date: datetime
    liters: float
    total_cost: float = 0
    odometer_km: float = 0
    notes: str | None = None


class BudgetPlanCreate(BaseModel):
    budget_name: str
    company_id: int | None = None
    branch_id: int | None = None
    fiscal_year: int
    category: str
    planned_amount: float = 0
    notes: str | None = None


class BudgetPlanUpdate(BaseModel):
    budget_name: str | None = None
    planned_amount: float | None = None
    actual_amount: float | None = None
    status: str | None = None
    notes: str | None = None


class CostCenterCreate(BaseModel):
    code: str
    name: str
    company_id: int | None = None
    branch_id: int | None = None
    manager_name: str | None = None
    notes: str | None = None


class CostCenterUpdate(BaseModel):
    name: str | None = None
    manager_name: str | None = None
    status: str | None = None
    notes: str | None = None


class CostCenterEntryCreate(BaseModel):
    cost_center_id: int
    entry_date: datetime
    entry_type: str
    amount: float
    reference_type: str | None = None
    reference_id: int | None = None
    description: str | None = None


class ProjectBoardCreate(BaseModel):
    project_code: str
    project_name: str
    company_id: int | None = None
    branch_id: int | None = None
    owner_name: str | None = None
    start_date: datetime | None = None
    end_date: datetime | None = None
    notes: str | None = None


class ProjectBoardUpdate(BaseModel):
    project_name: str | None = None
    owner_name: str | None = None
    status: str | None = None
    start_date: datetime | None = None
    end_date: datetime | None = None
    notes: str | None = None


class ProjectTaskCreate(BaseModel):
    project_id: int
    title: str
    stage: str = "todo"
    priority: str = "medium"
    assigned_to: str | None = None
    due_date: datetime | None = None
    progress_percent: float = 0
    notes: str | None = None


class ProjectTaskUpdate(BaseModel):
    title: str | None = None
    stage: str | None = None
    priority: str | None = None
    assigned_to: str | None = None
    due_date: datetime | None = None
    progress_percent: float | None = None
    notes: str | None = None


class SystemNotificationCreate(BaseModel):
    user_id: int | None = None
    notification_type: str
    title: str
    message: str
    reference_type: str | None = None
    reference_id: int | None = None
    priority: str = "medium"


class SystemNotificationUpdate(BaseModel):
    is_read: bool | None = None
    priority: str | None = None


class QualityInspectionCreate(BaseModel):
    inspection_code: str
    inspection_type: str
    product_id: int | None = None
    warehouse_id: int | None = None
    supplier_id: int | None = None
    customer_id: int | None = None
    quantity_checked: float = 0
    quantity_passed: float = 0
    quantity_failed: float = 0
    inspector_name: str | None = None
    notes: str | None = None


class QualityInspectionUpdate(BaseModel):
    quantity_passed: float | None = None
    quantity_failed: float | None = None
    inspector_name: str | None = None
    result_status: str | None = None
    notes: str | None = None


class QualityNonConformanceCreate(BaseModel):
    inspection_id: int
    issue_title: str
    severity: str = "medium"
    action_required: str | None = None
    notes: str | None = None


class QualityNonConformanceUpdate(BaseModel):
    severity: str | None = None
    action_required: str | None = None
    status: str | None = None
    notes: str | None = None


class ReturnRequestItemCreate(BaseModel):
    product_id: int
    quantity: float
    unit_price: float = 0
    reason: str | None = None


class ReturnRequestCreate(BaseModel):
    return_code: str
    return_type: str
    customer_id: int | None = None
    supplier_id: int | None = None
    warehouse_id: int | None = None
    reason: str | None = None
    notes: str | None = None
    items: list[ReturnRequestItemCreate] = []


class ReturnRequestUpdate(BaseModel):
    status: str | None = None
    reason: str | None = None
    notes: str | None = None


class SalesTargetCreate(BaseModel):
    target_name: str
    company_id: int | None = None
    branch_id: int | None = None
    user_id: int | None = None
    target_period: str
    period_label: str
    target_amount: float = 0
    notes: str | None = None


class SalesTargetUpdate(BaseModel):
    achieved_amount: float | None = None
    status: str | None = None
    notes: str | None = None


class CrmOpportunityCreate(BaseModel):
    opportunity_code: str
    title: str
    customer_id: int | None = None
    company_id: int | None = None
    branch_id: int | None = None
    stage: str = "lead"
    expected_value: float = 0
    probability_percent: float = 0
    expected_close_date: datetime | None = None
    owner_name: str | None = None
    source: str | None = None
    notes: str | None = None


class CrmOpportunityUpdate(BaseModel):
    stage: str | None = None
    expected_value: float | None = None
    probability_percent: float | None = None
    expected_close_date: datetime | None = None
    owner_name: str | None = None
    source: str | None = None
    notes: str | None = None


class PurchaseAgreementItemCreate(BaseModel):
    product_id: int
    agreed_price: float = 0
    min_qty: float = 0
    lead_time_days: int = 0
    notes: str | None = None


class PurchaseAgreementCreate(BaseModel):
    agreement_code: str
    supplier_id: int
    company_id: int | None = None
    branch_id: int | None = None
    start_date: datetime | None = None
    end_date: datetime | None = None
    payment_terms: str | None = None
    currency_code: str | None = None
    notes: str | None = None
    items: list[PurchaseAgreementItemCreate] = []


class PurchaseAgreementUpdate(BaseModel):
    start_date: datetime | None = None
    end_date: datetime | None = None
    payment_terms: str | None = None
    currency_code: str | None = None
    status: str | None = None
    notes: str | None = None


class ServiceOrderPartCreate(BaseModel):
    product_id: int
    quantity: float
    unit_cost: float = 0
    notes: str | None = None


class ServiceOrderLaborCreate(BaseModel):
    labor_title: str
    hours: float = 0
    hourly_rate: float = 0
    technician_name: str | None = None
    notes: str | None = None


class ServiceOrderCreate(BaseModel):
    service_code: str
    customer_id: int | None = None
    company_id: int | None = None
    branch_id: int | None = None
    machine_model: str | None = None
    serial_number: str | None = None
    complaint: str | None = None
    diagnosis: str | None = None
    assigned_technician: str | None = None
    estimated_cost: float = 0
    warranty_status: str | None = None
    notes: str | None = None
    parts: list[ServiceOrderPartCreate] = []
    labor: list[ServiceOrderLaborCreate] = []


class ServiceOrderUpdate(BaseModel):
    diagnosis: str | None = None
    assigned_technician: str | None = None
    status: str | None = None
    estimated_cost: float | None = None
    actual_cost: float | None = None
    warranty_status: str | None = None
    notes: str | None = None


class EquipmentInstalledPartCreate(BaseModel):
    product_id: int
    installed_date: datetime | None = None
    quantity: float = 0
    source_type: str | None = None
    source_id: int | None = None
    notes: str | None = None


class EquipmentSerialCreate(BaseModel):
    serial_number: str
    machine_model: str | None = None
    customer_id: int | None = None
    company_id: int | None = None
    branch_id: int | None = None
    ownership_status: str = "active"
    warranty_start: datetime | None = None
    warranty_end: datetime | None = None
    delivery_date: datetime | None = None
    notes: str | None = None
    installed_parts: list[EquipmentInstalledPartCreate] = []


class EquipmentSerialUpdate(BaseModel):
    customer_id: int | None = None
    ownership_status: str | None = None
    warranty_start: datetime | None = None
    warranty_end: datetime | None = None
    delivery_date: datetime | None = None
    notes: str | None = None


class DeliveryDispatchItemCreate(BaseModel):
    product_id: int
    quantity: float
    unit_price: float = 0
    notes: str | None = None


class DeliveryDispatchCreate(BaseModel):
    dispatch_code: str
    customer_id: int | None = None
    company_id: int | None = None
    branch_id: int | None = None
    warehouse_id: int | None = None
    delivery_address: str | None = None
    scheduled_date: datetime | None = None
    driver_name: str | None = None
    vehicle_reference: str | None = None
    route_notes: str | None = None
    notes: str | None = None
    items: list[DeliveryDispatchItemCreate] = []


class DeliveryDispatchUpdate(BaseModel):
    scheduled_date: datetime | None = None
    driver_name: str | None = None
    vehicle_reference: str | None = None
    route_notes: str | None = None
    proof_of_delivery: str | None = None
    status: str | None = None
    notes: str | None = None


class RolePermissionCreate(BaseModel):
    module_key: str
    can_view: bool = True
    can_create: bool = False
    can_update: bool = False
    can_delete: bool = False
    notes: str | None = None


class RoleProfileCreate(BaseModel):
    role_code: str
    role_name: str
    description: str | None = None
    company_id: int | None = None
    branch_id: int | None = None
    permissions: list[RolePermissionCreate] = []


class RoleProfileUpdate(BaseModel):
    role_name: str | None = None
    description: str | None = None
    is_active: bool | None = None


class UserRoleAssignmentCreate(BaseModel):
    user_id: int
    role_id: int
    company_id: int | None = None
    branch_id: int | None = None


class UserRoleAssignmentUpdate(BaseModel):
    is_active: bool | None = None


class InventoryValuationSnapshotCreate(BaseModel):
    snapshot_code: str
    valuation_method: str = "moving_average"
    notes: str | None = None


class ApprovalInboxItemCreate(BaseModel):
    document_type: str
    document_id: int
    document_code: str | None = None
    requested_by: str | None = None
    assigned_to: str | None = None
    company_id: int | None = None
    branch_id: int | None = None
    priority: str = "medium"
    remarks: str | None = None


class ApprovalInboxItemUpdate(BaseModel):
    assigned_to: str | None = None
    priority: str | None = None
    status: str | None = None
    remarks: str | None = None


class TechnicianMobileTaskCreate(BaseModel):
    task_code: str
    service_order_id: int | None = None
    technician_name: str
    title: str
    description: str | None = None
    location_text: str | None = None


class TechnicianMobileTaskUpdate(BaseModel):
    status: str | None = None
    checkin_time: datetime | None = None
    checkout_time: datetime | None = None
    completion_notes: str | None = None


class TreasuryAccountCreate(BaseModel):
    account_code: str
    account_name: str
    account_type: str
    currency_code: str = "EGP"
    opening_balance: float = 0
    company_id: int | None = None
    branch_id: int | None = None
    notes: str | None = None


class TreasuryTransactionCreate(BaseModel):
    transaction_code: str
    transaction_type: str
    from_account_id: int | None = None
    to_account_id: int | None = None
    amount: float
    reference_type: str | None = None
    reference_id: int | None = None
    description: str | None = None

class LeadCreate(BaseModel):
    lead_code: str
    name: str
    phone: str | None = None
    source: str | None = None
    notes: str | None = None


class AutomationRuleCreate(BaseModel):
    rule_code: str
    rule_name: str
    trigger_type: str
    action_type: str
    notes: str | None = None


class AutomationRuleUpdate(BaseModel):
    is_active: bool | None = None
    notes: str | None = None
