from sqlalchemy import Boolean, Column, DateTime, Float, ForeignKey, Integer, String, UniqueConstraint, JSON
from sqlalchemy.orm import relationship
from datetime import datetime
from backend.database import Base

class Company(Base):
    __tablename__ = "companies"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, unique=True, nullable=False)
    code = Column(String, unique=True, nullable=False, index=True)
    is_active = Column(Boolean, default=True, nullable=False)


class Branch(Base):
    __tablename__ = "branches"

    id = Column(Integer, primary_key=True, index=True)
    company_id = Column(Integer, ForeignKey("companies.id"), nullable=False, index=True)
    name = Column(String, nullable=False)
    code = Column(String, nullable=False)
    address = Column(String, nullable=True)
    is_active = Column(Boolean, default=True, nullable=False)

    company = relationship("Company")


class Product(Base):
    __tablename__ = "products"

    id = Column(Integer, primary_key=True, index=True)
    part_number = Column(String, unique=True, index=True, nullable=False)
    name = Column(String, nullable=False)
    machine_model = Column(String, nullable=True)
    purchase_price = Column(Float, nullable=True)
    sale_price = Column(Float, nullable=True)
    barcode = Column(String, unique=True, index=True, nullable=True)
    qr_code = Column(String, unique=True, index=True, nullable=True)
    image_path = Column(String, nullable=True)
    reorder_min_qty = Column(Integer, default=10, nullable=False)
    reorder_target_qty = Column(Integer, default=20, nullable=False)
    preferred_supplier_id = Column(Integer, ForeignKey("suppliers.id"), nullable=True, index=True)


class Warehouse(Base):
    __tablename__ = "warehouses"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, unique=True, nullable=False)
    location = Column(String, nullable=False)


class Stock(Base):
    __tablename__ = "stock"
    __table_args__ = (
        UniqueConstraint("product_id", "warehouse_id", name="uq_stock_product_warehouse"),
    )

    id = Column(Integer, primary_key=True, index=True)
    product_id = Column(Integer, ForeignKey("products.id"), nullable=False, index=True)
    warehouse_id = Column(Integer, ForeignKey("warehouses.id"), nullable=False, index=True)
    quantity = Column(Integer, default=0, nullable=False)


class StockMovement(Base):
    __tablename__ = "stock_movements"

    id = Column(Integer, primary_key=True, index=True)
    product_id = Column(Integer, ForeignKey("products.id"), nullable=False, index=True)
    warehouse_id = Column(Integer, ForeignKey("warehouses.id"), nullable=False, index=True)
    movement_type = Column(String, nullable=False)  # add, transfer_in, transfer_out, purchase_in, sale_out
    quantity = Column(Integer, nullable=False)
    reference_type = Column(String, nullable=True)
    reference_id = Column(Integer, nullable=True)
    note = Column(String, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    product = relationship("Product")
    warehouse = relationship("Warehouse")


class Account(Base):
    __tablename__ = "accounts"

    id = Column(Integer, primary_key=True, index=True)
    code = Column(String, unique=True, nullable=False, index=True)
    name = Column(String, nullable=False)
    account_type = Column(String, nullable=False)  # asset, liability, equity, revenue, expense
    parent_id = Column(Integer, ForeignKey("accounts.id"), nullable=True)
    is_active = Column(Boolean, default=True, nullable=False)

    parent = relationship("Account", remote_side=[id])


class JournalEntry(Base):
    __tablename__ = "journal_entries"

    id = Column(Integer, primary_key=True, index=True)
    entry_date = Column(DateTime, default=datetime.utcnow, nullable=False)
    description = Column(String, nullable=True)
    reference_type = Column(String, nullable=True)
    reference_id = Column(Integer, nullable=True)
    created_by = Column(String, nullable=True)
    total_debit = Column(Float, default=0, nullable=False)
    total_credit = Column(Float, default=0, nullable=False)

    lines = relationship("JournalLine", back_populates="entry", cascade="all, delete-orphan")


class JournalLine(Base):
    __tablename__ = "journal_lines"

    id = Column(Integer, primary_key=True, index=True)
    journal_entry_id = Column(Integer, ForeignKey("journal_entries.id"), nullable=False, index=True)
    account_id = Column(Integer, ForeignKey("accounts.id"), nullable=False, index=True)
    debit = Column(Float, default=0, nullable=False)
    credit = Column(Float, default=0, nullable=False)
    note = Column(String, nullable=True)

    entry = relationship("JournalEntry", back_populates="lines")
    account = relationship("Account")


class AuditLog(Base):
    __tablename__ = "audit_logs"

    id = Column(Integer, primary_key=True, index=True)
    username = Column(String, nullable=True)
    action = Column(String, nullable=False)
    entity_type = Column(String, nullable=False)
    entity_id = Column(Integer, nullable=True)
    details = Column(String, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)


class CustomerPayment(Base):
    __tablename__ = "customer_payments"

    id = Column(Integer, primary_key=True, index=True)
    customer_id = Column(Integer, ForeignKey("customers.id"), nullable=False, index=True)
    sale_id = Column(Integer, ForeignKey("sales.id"), nullable=True, index=True)
    amount = Column(Float, nullable=False)
    note = Column(String, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    customer = relationship("Customer")


class SupplierPayment(Base):
    __tablename__ = "supplier_payments"

    id = Column(Integer, primary_key=True, index=True)
    supplier_id = Column(Integer, ForeignKey("suppliers.id"), nullable=False, index=True)
    purchase_id = Column(Integer, ForeignKey("purchases.id"), nullable=True, index=True)
    amount = Column(Float, nullable=False)
    note = Column(String, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    supplier = relationship("Supplier")
class UserScope(Base):
    __tablename__ = "user_scopes"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    company_id = Column(Integer, ForeignKey("companies.id"), nullable=True, index=True)
    branch_id = Column(Integer, ForeignKey("branches.id"), nullable=True, index=True)
    warehouse_id = Column(Integer, ForeignKey("warehouses.id"), nullable=True, index=True)
    can_approve_transfers = Column(Boolean, default=False, nullable=False)
    can_manage_scope = Column(Boolean, default=False, nullable=False)

    user = relationship("User")
    company = relationship("Company")
    branch = relationship("Branch")
    warehouse = relationship("Warehouse")


class TransferRequest(Base):
    __tablename__ = "transfer_requests"

    id = Column(Integer, primary_key=True, index=True)
    product_id = Column(Integer, ForeignKey("products.id"), nullable=False, index=True)
    from_warehouse_id = Column(Integer, ForeignKey("warehouses.id"), nullable=False, index=True)
    to_warehouse_id = Column(Integer, ForeignKey("warehouses.id"), nullable=False, index=True)
    quantity = Column(Integer, nullable=False)
    status = Column(String, default="pending", nullable=False)
    note = Column(String, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    product = relationship("Product", foreign_keys=[product_id])
    from_warehouse = relationship("Warehouse", foreign_keys=[from_warehouse_id])
    to_warehouse = relationship("Warehouse", foreign_keys=[to_warehouse_id])


class Attendance(Base):
    __tablename__ = "attendance"

    id = Column(Integer, primary_key=True, index=True)
    employee_id = Column(Integer, ForeignKey("employees.id"), nullable=False, index=True)
    attendance_date = Column(DateTime, default=datetime.utcnow, nullable=False)
    check_in = Column(String, nullable=True)
    check_out = Column(String, nullable=True)
    status = Column(String, default="present", nullable=False)  # present, absent, late
    overtime_hours = Column(Float, default=0, nullable=False)
    note = Column(String, nullable=True)

    employee = relationship("Employee")


class LeaveRequest(Base):
    __tablename__ = "leave_requests"

    id = Column(Integer, primary_key=True, index=True)
    employee_id = Column(Integer, ForeignKey("employees.id"), nullable=False, index=True)
    leave_type = Column(String, nullable=False)
    start_date = Column(String, nullable=False)
    end_date = Column(String, nullable=False)
    reason = Column(String, nullable=True)
    status = Column(String, default="pending", nullable=False)  # pending, approved, rejected

    employee = relationship("Employee")


class TaskItem(Base):
    __tablename__ = "tasks"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String, nullable=False)
    description = Column(String, nullable=True)
    assigned_employee_id = Column(Integer, ForeignKey("employees.id"), nullable=True, index=True)
    priority = Column(String, default="medium", nullable=False)
    status = Column(String, default="open", nullable=False)  # open, in_progress, done
    due_date = Column(String, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    employee = relationship("Employee")


class Role(Base):
    __tablename__ = "roles"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, unique=True, nullable=False)

    users = relationship("User", back_populates="role")


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    username = Column(String, unique=True, nullable=False)
    full_name = Column(String, nullable=False)
    password_hash = Column(String, nullable=False)
    role_id = Column(Integer, ForeignKey("roles.id"), nullable=False)
    is_active = Column(Boolean, default=True, nullable=False)
    preferred_language = Column(String, default="en", nullable=False)

    role = relationship("Role", back_populates="users")


class CompanySetting(Base):
    __tablename__ = "company_settings"

    id = Column(Integer, primary_key=True, index=True)
    company_name_en = Column(String, nullable=False)
    company_name_ar = Column(String, nullable=False)
    default_language = Column(String, default="en", nullable=False)
    currency_code = Column(String, default="EGP", nullable=False)
    timezone = Column(String, default="Africa/Cairo", nullable=False)
    logo_path = Column(String, nullable=True)
    invoice_primary_color = Column(String, default="#111827", nullable=True)
    invoice_secondary_color = Column(String, default="#6b7280", nullable=True)
    invoice_footer_text = Column(String, nullable=True)


class Customer(Base):
    __tablename__ = "customers"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    phone = Column(String, nullable=True)
    email = Column(String, nullable=True)
    address = Column(String, nullable=True)
    balance = Column(Float, default=0, nullable=False)


class Supplier(Base):
    __tablename__ = "suppliers"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    phone = Column(String, nullable=True)
    email = Column(String, nullable=True)
    address = Column(String, nullable=True)
    balance = Column(Float, default=0, nullable=False)


class Sale(Base):
    __tablename__ = "sales"

    id = Column(Integer, primary_key=True, index=True)
    customer_id = Column(Integer, ForeignKey("customers.id"), nullable=False)
    warehouse_id = Column(Integer, ForeignKey("warehouses.id"), nullable=False)
    total_amount = Column(Float, default=0, nullable=False)
    paid_amount = Column(Float, default=0, nullable=False)
    payment_status = Column(String, default="unpaid", nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    customer = relationship("Customer")
    warehouse = relationship("Warehouse")
    items = relationship("SaleItem", back_populates="sale", cascade="all, delete-orphan")


class SaleItem(Base):
    __tablename__ = "sale_items"

    id = Column(Integer, primary_key=True, index=True)
    sale_id = Column(Integer, ForeignKey("sales.id"), nullable=False)
    product_id = Column(Integer, ForeignKey("products.id"), nullable=False)
    quantity = Column(Integer, nullable=False)
    unit_price = Column(Float, nullable=False)
    line_total = Column(Float, nullable=False)

    sale = relationship("Sale", back_populates="items")
    product = relationship("Product")


class Purchase(Base):
    __tablename__ = "purchases"

    id = Column(Integer, primary_key=True, index=True)
    supplier_id = Column(Integer, ForeignKey("suppliers.id"), nullable=False)
    warehouse_id = Column(Integer, ForeignKey("warehouses.id"), nullable=False)
    total_amount = Column(Float, default=0, nullable=False)
    paid_amount = Column(Float, default=0, nullable=False)
    payment_status = Column(String, default="unpaid", nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    supplier = relationship("Supplier")
    warehouse = relationship("Warehouse")
    items = relationship("PurchaseItem", back_populates="purchase", cascade="all, delete-orphan")


class PurchaseItem(Base):
    __tablename__ = "purchase_items"

    id = Column(Integer, primary_key=True, index=True)
    purchase_id = Column(Integer, ForeignKey("purchases.id"), nullable=False)
    product_id = Column(Integer, ForeignKey("products.id"), nullable=False)
    quantity = Column(Integer, nullable=False)
    unit_price = Column(Float, nullable=False)
    line_total = Column(Float, nullable=False)

    purchase = relationship("Purchase", back_populates="items")
    product = relationship("Product")


class Expense(Base):
    __tablename__ = "expenses"

    id = Column(Integer, primary_key=True, index=True)
    category = Column(String, nullable=False)
    description = Column(String, nullable=True)
    amount = Column(Float, nullable=False)
    location = Column(String, nullable=True)
    expense_date = Column(DateTime, default=datetime.utcnow, nullable=False)


class Employee(Base):
    __tablename__ = "employees"

    id = Column(Integer, primary_key=True, index=True)
    full_name = Column(String, nullable=False)
    job_title = Column(String, nullable=False)
    department = Column(String, nullable=True)
    branch = Column(String, nullable=True)
    base_salary = Column(Float, nullable=False)
    phone = Column(String, nullable=True)
    is_active = Column(Boolean, default=True, nullable=False)


class Payroll(Base):
    __tablename__ = "payroll"

    id = Column(Integer, primary_key=True, index=True)
    employee_id = Column(Integer, ForeignKey("employees.id"), nullable=False)
    payroll_month = Column(String, nullable=False)
    base_salary = Column(Float, nullable=False)
    bonus = Column(Float, default=0, nullable=False)
    deduction = Column(Float, default=0, nullable=False)
    net_salary = Column(Float, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    employee = relationship("Employee")



class UserTheme(Base):
    __tablename__ = "user_themes"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, unique=True, index=True)
    theme_mode = Column(String, nullable=False, default="light")
    active_preset = Column(String, nullable=True)
    theme_data = Column(JSON, nullable=False, default=dict)

    user = relationship("User")



class Notification(Base):
    __tablename__ = "notifications"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    title = Column(String, nullable=False)
    message = Column(String, nullable=False)
    category = Column(String, nullable=True)
    is_read = Column(Boolean, default=False, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    user = relationship("User")



class DraftPurchaseOrder(Base):
    __tablename__ = "draft_purchase_orders"

    id = Column(Integer, primary_key=True, index=True)
    supplier_id = Column(Integer, ForeignKey("suppliers.id"), nullable=True, index=True)
    warehouse_id = Column(Integer, ForeignKey("warehouses.id"), nullable=True, index=True)
    status = Column(String, default="draft", nullable=False)
    notes = Column(String, nullable=True)
    total_estimated_cost = Column(Float, default=0, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    supplier = relationship("Supplier")
    warehouse = relationship("Warehouse")


class DraftPurchaseOrderItem(Base):
    __tablename__ = "draft_purchase_order_items"

    id = Column(Integer, primary_key=True, index=True)
    draft_purchase_order_id = Column(Integer, ForeignKey("draft_purchase_orders.id"), nullable=False, index=True)
    product_id = Column(Integer, ForeignKey("products.id"), nullable=False, index=True)
    quantity = Column(Integer, nullable=False)
    estimated_unit_cost = Column(Float, default=0, nullable=False)
    estimated_total_cost = Column(Float, default=0, nullable=False)

    draft_purchase_order = relationship("DraftPurchaseOrder")
    product = relationship("Product")



class ApprovalRequest(Base):
    __tablename__ = "approval_requests"

    id = Column(Integer, primary_key=True, index=True)
    approval_type = Column(String, nullable=False, index=True)  # purchase, transfer, expense, discount
    reference_type = Column(String, nullable=True)
    reference_id = Column(Integer, nullable=True)
    requested_by_user_id = Column(Integer, ForeignKey("users.id"), nullable=True, index=True)
    approved_by_user_id = Column(Integer, ForeignKey("users.id"), nullable=True, index=True)
    status = Column(String, default="pending", nullable=False)  # pending, approved, rejected
    level_required = Column(Integer, default=1, nullable=False)
    current_level = Column(Integer, default=1, nullable=False)
    title = Column(String, nullable=True)
    notes = Column(String, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    approved_at = Column(DateTime, nullable=True)

    requested_by = relationship("User", foreign_keys=[requested_by_user_id])
    approved_by = relationship("User", foreign_keys=[approved_by_user_id])



class Quotation(Base):
    __tablename__ = "quotations"

    id = Column(Integer, primary_key=True, index=True)
    customer_id = Column(Integer, ForeignKey("customers.id"), nullable=False, index=True)
    warehouse_id = Column(Integer, ForeignKey("warehouses.id"), nullable=True, index=True)
    status = Column(String, default="draft", nullable=False)  # draft, approved, converted
    total_amount = Column(Float, default=0, nullable=False)
    notes = Column(String, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    customer = relationship("Customer")
    warehouse = relationship("Warehouse")


class QuotationItem(Base):
    __tablename__ = "quotation_items"

    id = Column(Integer, primary_key=True, index=True)
    quotation_id = Column(Integer, ForeignKey("quotations.id"), nullable=False, index=True)
    product_id = Column(Integer, ForeignKey("products.id"), nullable=False, index=True)
    quantity = Column(Integer, nullable=False)
    unit_price = Column(Float, default=0, nullable=False)
    line_total = Column(Float, default=0, nullable=False)

    quotation = relationship("Quotation")
    product = relationship("Product")


class SalesOrder(Base):
    __tablename__ = "sales_orders"

    id = Column(Integer, primary_key=True, index=True)
    customer_id = Column(Integer, ForeignKey("customers.id"), nullable=False, index=True)
    warehouse_id = Column(Integer, ForeignKey("warehouses.id"), nullable=True, index=True)
    quotation_id = Column(Integer, ForeignKey("quotations.id"), nullable=True, index=True)
    status = Column(String, default="open", nullable=False)  # open, invoiced, cancelled
    total_amount = Column(Float, default=0, nullable=False)
    notes = Column(String, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    customer = relationship("Customer")
    warehouse = relationship("Warehouse")
    quotation = relationship("Quotation")


class SalesOrderItem(Base):
    __tablename__ = "sales_order_items"

    id = Column(Integer, primary_key=True, index=True)
    sales_order_id = Column(Integer, ForeignKey("sales_orders.id"), nullable=False, index=True)
    product_id = Column(Integer, ForeignKey("products.id"), nullable=False, index=True)
    quantity = Column(Integer, nullable=False)
    unit_price = Column(Float, default=0, nullable=False)
    line_total = Column(Float, default=0, nullable=False)

    sales_order = relationship("SalesOrder")
    product = relationship("Product")



class ReportTemplate(Base):
    __tablename__ = "report_templates"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    report_type = Column(String, nullable=False)  # sales, purchases, stock
    columns_json = Column(JSON, nullable=False, default=list)
    filters_json = Column(JSON, nullable=False, default=dict)
    created_by_user_id = Column(Integer, ForeignKey("users.id"), nullable=True, index=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    created_by = relationship("User")



class DocumentSequence(Base):
    __tablename__ = "document_sequences"

    id = Column(Integer, primary_key=True, index=True)
    document_type = Column(String, nullable=False, index=True)
    prefix = Column(String, nullable=False, default="")
    next_number = Column(Integer, nullable=False, default=1)
    padding = Column(Integer, nullable=False, default=4)
    company_id = Column(Integer, ForeignKey("companies.id"), nullable=True, index=True)
    branch_id = Column(Integer, ForeignKey("branches.id"), nullable=True, index=True)
    reset_rule = Column(String, nullable=False, default="never")  # never, yearly, monthly

    company = relationship("Company")
    branch = relationship("Branch")



class ApprovalWorkflowRule(Base):
    __tablename__ = "approval_workflow_rules"

    id = Column(Integer, primary_key=True, index=True)
    workflow_type = Column(String, nullable=False, index=True)  # purchase, transfer, expense, discount, stock_adjustment
    name = Column(String, nullable=False)
    min_amount = Column(Float, default=0, nullable=False)
    max_amount = Column(Float, nullable=True)
    required_levels = Column(Integer, default=1, nullable=False)
    allowed_role = Column(String, nullable=True)  # Manager, Finance, Admin...
    is_active = Column(Boolean, default=True, nullable=False)
    notes = Column(String, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)



class CustomerFollowUp(Base):
    __tablename__ = "customer_followups"

    id = Column(Integer, primary_key=True, index=True)
    customer_id = Column(Integer, ForeignKey("customers.id"), nullable=False, index=True)
    title = Column(String, nullable=False)
    note = Column(String, nullable=True)
    status = Column(String, default="open", nullable=False)  # open, done, lost
    priority = Column(String, default="normal", nullable=False)  # low, normal, high
    followup_date = Column(DateTime, nullable=True)
    created_by_user_id = Column(Integer, ForeignKey("users.id"), nullable=True, index=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    customer = relationship("Customer")
    created_by = relationship("User")



class DeliveryNote(Base):
    __tablename__ = "delivery_notes"

    id = Column(Integer, primary_key=True, index=True)
    sales_order_id = Column(Integer, ForeignKey("sales_orders.id"), nullable=True, index=True)
    sale_id = Column(Integer, ForeignKey("sales.id"), nullable=True, index=True)
    customer_id = Column(Integer, ForeignKey("customers.id"), nullable=False, index=True)
    warehouse_id = Column(Integer, ForeignKey("warehouses.id"), nullable=True, index=True)
    status = Column(String, default="draft", nullable=False)  # draft, assigned, in_transit, delivered, cancelled
    driver_name = Column(String, nullable=True)
    vehicle_info = Column(String, nullable=True)
    address = Column(String, nullable=True)
    notes = Column(String, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    delivered_at = Column(DateTime, nullable=True)

    sales_order = relationship("SalesOrder")
    sale = relationship("Sale")
    customer = relationship("Customer")
    warehouse = relationship("Warehouse")


class DeliveryNoteItem(Base):
    __tablename__ = "delivery_note_items"

    id = Column(Integer, primary_key=True, index=True)
    delivery_note_id = Column(Integer, ForeignKey("delivery_notes.id"), nullable=False, index=True)
    product_id = Column(Integer, ForeignKey("products.id"), nullable=False, index=True)
    quantity = Column(Integer, nullable=False)

    delivery_note = relationship("DeliveryNote")
    product = relationship("Product")


class Warranty(Base):
    __tablename__ = "warranties"

    id = Column(Integer, primary_key=True, index=True)
    sale_id = Column(Integer, ForeignKey("sales.id"), nullable=False)
    product_id = Column(Integer, ForeignKey("products.id"), nullable=False)
    customer_id = Column(Integer, ForeignKey("customers.id"), nullable=False)

    start_date = Column(DateTime, default=datetime.utcnow)
    end_date = Column(DateTime, nullable=True)

    status = Column(String, default="active")  # active, expired, claimed
    notes = Column(String, nullable=True)

    sale = relationship("Sale")
    product = relationship("Product")
    customer = relationship("Customer")



class ServiceTicket(Base):
    __tablename__ = "service_tickets"

    id = Column(Integer, primary_key=True, index=True)
    customer_id = Column(Integer, ForeignKey("customers.id"), nullable=False, index=True)
    warranty_id = Column(Integer, ForeignKey("warranties.id"), nullable=True, index=True)
    title = Column(String, nullable=False)
    issue_description = Column(String, nullable=True)
    status = Column(String, default="open", nullable=False)  # open, assigned, in_progress, done, cancelled
    technician_name = Column(String, nullable=True)
    priority = Column(String, default="normal", nullable=False)  # low, normal, high
    opened_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    closed_at = Column(DateTime, nullable=True)

    customer = relationship("Customer")
    warranty = relationship("Warranty")


class ServiceTicketPart(Base):
    __tablename__ = "service_ticket_parts"

    id = Column(Integer, primary_key=True, index=True)
    service_ticket_id = Column(Integer, ForeignKey("service_tickets.id"), nullable=False, index=True)
    product_id = Column(Integer, ForeignKey("products.id"), nullable=False, index=True)
    warehouse_id = Column(Integer, ForeignKey("warehouses.id"), nullable=True, index=True)
    quantity = Column(Integer, nullable=False)

    service_ticket = relationship("ServiceTicket")
    product = relationship("Product")
    warehouse = relationship("Warehouse")



class PurchaseRequest(Base):
    __tablename__ = "purchase_requests"

    id = Column(Integer, primary_key=True, index=True)
    requested_by_user_id = Column(Integer, ForeignKey("users.id"), nullable=True, index=True)
    supplier_id = Column(Integer, ForeignKey("suppliers.id"), nullable=True, index=True)
    warehouse_id = Column(Integer, ForeignKey("warehouses.id"), nullable=True, index=True)
    status = Column(String, default="draft", nullable=False)  # draft, submitted, approved, converted, rejected
    notes = Column(String, nullable=True)
    total_estimated_cost = Column(Float, default=0, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    requested_by = relationship("User")
    supplier = relationship("Supplier")
    warehouse = relationship("Warehouse")


class PurchaseRequestItem(Base):
    __tablename__ = "purchase_request_items"

    id = Column(Integer, primary_key=True, index=True)
    purchase_request_id = Column(Integer, ForeignKey("purchase_requests.id"), nullable=False, index=True)
    product_id = Column(Integer, ForeignKey("products.id"), nullable=False, index=True)
    quantity = Column(Integer, nullable=False)
    estimated_unit_cost = Column(Float, default=0, nullable=False)
    estimated_total_cost = Column(Float, default=0, nullable=False)

    purchase_request = relationship("PurchaseRequest")
    product = relationship("Product")



class ExpenseRequest(Base):
    __tablename__ = "expense_requests"

    id = Column(Integer, primary_key=True, index=True)
    requested_by_user_id = Column(Integer, ForeignKey("users.id"), nullable=True, index=True)
    company_id = Column(Integer, ForeignKey("companies.id"), nullable=True, index=True)
    branch_id = Column(Integer, ForeignKey("branches.id"), nullable=True, index=True)
    warehouse_id = Column(Integer, ForeignKey("warehouses.id"), nullable=True, index=True)
    title = Column(String, nullable=False)
    category = Column(String, nullable=True)
    amount = Column(Float, default=0, nullable=False)
    receipt_path = Column(String, nullable=True)
    notes = Column(String, nullable=True)
    status = Column(String, default="draft", nullable=False)  # draft, submitted, approved, paid, rejected
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    approved_at = Column(DateTime, nullable=True)
    paid_at = Column(DateTime, nullable=True)

    requested_by = relationship("User")
    company = relationship("Company")
    branch = relationship("Branch")
    warehouse = relationship("Warehouse")



class CashAccount(Base):
    __tablename__ = "cash_accounts"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    account_type = Column(String, nullable=False, default="cash")  # cash, bank
    company_id = Column(Integer, ForeignKey("companies.id"), nullable=True, index=True)
    branch_id = Column(Integer, ForeignKey("branches.id"), nullable=True, index=True)
    current_balance = Column(Float, default=0, nullable=False)
    is_active = Column(Boolean, default=True, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    company = relationship("Company")
    branch = relationship("Branch")


class CashTransaction(Base):
    __tablename__ = "cash_transactions"

    id = Column(Integer, primary_key=True, index=True)
    cash_account_id = Column(Integer, ForeignKey("cash_accounts.id"), nullable=False, index=True)
    transaction_type = Column(String, nullable=False)  # receipt, payment, transfer_in, transfer_out
    amount = Column(Float, nullable=False)
    reference_type = Column(String, nullable=True)
    reference_id = Column(Integer, nullable=True)
    notes = Column(String, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    cash_account = relationship("CashAccount")



class SupplierPriceHistory(Base):
    __tablename__ = "supplier_price_history"

    id = Column(Integer, primary_key=True, index=True)
    supplier_id = Column(Integer, ForeignKey("suppliers.id"), nullable=False, index=True)
    product_id = Column(Integer, ForeignKey("products.id"), nullable=False, index=True)
    unit_price = Column(Float, nullable=False)
    lead_time_days = Column(Integer, default=0, nullable=False)
    notes = Column(String, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    supplier = relationship("Supplier")
    product = relationship("Product")



class DashboardLayout(Base):
    __tablename__ = "dashboard_layouts"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True, index=True)
    name = Column(String, nullable=False)
    widgets_json = Column(JSON, nullable=False, default=list)
    is_default = Column(Boolean, default=False, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    user = relationship("User")



class DocumentMessageLog(Base):
    __tablename__ = "document_message_logs"

    id = Column(Integer, primary_key=True, index=True)
    channel = Column(String, nullable=False)  # email, whatsapp
    recipient = Column(String, nullable=False)
    document_type = Column(String, nullable=False)
    document_id = Column(Integer, nullable=False)
    subject = Column(String, nullable=True)
    message = Column(String, nullable=True)
    status = Column(String, default="queued", nullable=False)  # queued, sent, failed
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)



class FixedAsset(Base):
    __tablename__ = "fixed_assets"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    asset_code = Column(String, nullable=False, unique=True, index=True)
    company_id = Column(Integer, ForeignKey("companies.id"), nullable=True, index=True)
    branch_id = Column(Integer, ForeignKey("branches.id"), nullable=True, index=True)
    purchase_date = Column(DateTime, nullable=True)
    purchase_cost = Column(Float, default=0, nullable=False)
    salvage_value = Column(Float, default=0, nullable=False)
    useful_life_months = Column(Integer, default=12, nullable=False)
    depreciation_method = Column(String, default="straight_line", nullable=False)
    status = Column(String, default="active", nullable=False)  # active, disposed
    notes = Column(String, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    company = relationship("Company")
    branch = relationship("Branch")


class AssetDepreciationEntry(Base):
    __tablename__ = "asset_depreciation_entries"

    id = Column(Integer, primary_key=True, index=True)
    fixed_asset_id = Column(Integer, ForeignKey("fixed_assets.id"), nullable=False, index=True)
    period_label = Column(String, nullable=False)
    depreciation_amount = Column(Float, default=0, nullable=False)
    accumulated_depreciation = Column(Float, default=0, nullable=False)
    book_value = Column(Float, default=0, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    fixed_asset = relationship("FixedAsset")



class PayrollRun(Base):
    __tablename__ = "payroll_runs"

    id = Column(Integer, primary_key=True, index=True)
    period_label = Column(String, nullable=False, index=True)
    company_id = Column(Integer, ForeignKey("companies.id"), nullable=True, index=True)
    branch_id = Column(Integer, ForeignKey("branches.id"), nullable=True, index=True)
    status = Column(String, default="draft", nullable=False)  # draft, processed, approved, paid
    notes = Column(String, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    company = relationship("Company")
    branch = relationship("Branch")


class PayrollSlip(Base):
    __tablename__ = "payroll_slips"

    id = Column(Integer, primary_key=True, index=True)
    payroll_run_id = Column(Integer, ForeignKey("payroll_runs.id"), nullable=False, index=True)
    employee_name = Column(String, nullable=False)
    basic_salary = Column(Float, default=0, nullable=False)
    allowances = Column(Float, default=0, nullable=False)
    deductions = Column(Float, default=0, nullable=False)
    net_salary = Column(Float, default=0, nullable=False)
    status = Column(String, default="draft", nullable=False)  # draft, approved, paid
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    payroll_run = relationship("PayrollRun")



class EmployeeMaster(Base):
    __tablename__ = "employee_master"

    id = Column(Integer, primary_key=True, index=True)
    employee_code = Column(String, nullable=False, unique=True, index=True)
    full_name = Column(String, nullable=False)
    company_id = Column(Integer, ForeignKey("companies.id"), nullable=True, index=True)
    branch_id = Column(Integer, ForeignKey("branches.id"), nullable=True, index=True)
    department = Column(String, nullable=True)
    job_title = Column(String, nullable=True)
    mobile = Column(String, nullable=True)
    email = Column(String, nullable=True)
    hire_date = Column(DateTime, nullable=True)
    basic_salary = Column(Float, default=0, nullable=False)
    status = Column(String, default="active", nullable=False)  # active, inactive
    notes = Column(String, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    company = relationship("Company")
    branch = relationship("Branch")


class EmployeeAttendance(Base):
    __tablename__ = "employee_attendance"

    id = Column(Integer, primary_key=True, index=True)
    employee_id = Column(Integer, ForeignKey("employee_master.id"), nullable=False, index=True)
    attendance_date = Column(DateTime, nullable=False, index=True)
    check_in = Column(String, nullable=True)
    check_out = Column(String, nullable=True)
    status = Column(String, default="present", nullable=False)  # present, absent, leave, late
    notes = Column(String, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    employee = relationship("EmployeeMaster")



class EmployeeAdvance(Base):
    __tablename__ = "employee_advances"

    id = Column(Integer, primary_key=True, index=True)
    employee_id = Column(Integer, ForeignKey("employee_master.id"), nullable=False, index=True)
    advance_type = Column(String, nullable=False, default="advance")  # advance, loan
    amount = Column(Float, default=0, nullable=False)
    installment_count = Column(Integer, default=1, nullable=False)
    monthly_installment = Column(Float, default=0, nullable=False)
    remaining_amount = Column(Float, default=0, nullable=False)
    start_period = Column(String, nullable=True)
    status = Column(String, default="draft", nullable=False)  # draft, submitted, approved, active, closed, rejected
    notes = Column(String, nullable=True)
    requested_by_user_id = Column(Integer, ForeignKey("users.id"), nullable=True, index=True)
    approved_by_user_id = Column(Integer, ForeignKey("users.id"), nullable=True, index=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    approved_at = Column(DateTime, nullable=True)

    employee = relationship("EmployeeMaster")
    requested_by = relationship("User", foreign_keys=[requested_by_user_id])
    approved_by = relationship("User", foreign_keys=[approved_by_user_id])


class EmployeeAdvanceDeduction(Base):
    __tablename__ = "employee_advance_deductions"

    id = Column(Integer, primary_key=True, index=True)
    advance_id = Column(Integer, ForeignKey("employee_advances.id"), nullable=False, index=True)
    period_label = Column(String, nullable=False)
    deduction_amount = Column(Float, default=0, nullable=False)
    remaining_amount = Column(Float, default=0, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    advance = relationship("EmployeeAdvance")



class EmployeeDocument(Base):
    __tablename__ = "employee_documents"

    id = Column(Integer, primary_key=True, index=True)
    employee_id = Column(Integer, ForeignKey("employee_master.id"), nullable=False, index=True)
    document_type = Column(String, nullable=False)  # id_card, contract, certificate, cv, license, other
    title = Column(String, nullable=False)
    file_path = Column(String, nullable=True)
    expiry_date = Column(DateTime, nullable=True)
    status = Column(String, default="active", nullable=False)  # active, expired, archived
    notes = Column(String, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    employee = relationship("EmployeeMaster")



class EmployeeEvaluation(Base):
    __tablename__ = "employee_evaluations"

    id = Column(Integer, primary_key=True, index=True)
    employee_id = Column(Integer, ForeignKey("employee_master.id"), nullable=False, index=True)
    reviewer_name = Column(String, nullable=False)
    review_period = Column(String, nullable=False, index=True)
    punctuality_score = Column(Float, default=0, nullable=False)
    productivity_score = Column(Float, default=0, nullable=False)
    teamwork_score = Column(Float, default=0, nullable=False)
    behavior_score = Column(Float, default=0, nullable=False)
    total_score = Column(Float, default=0, nullable=False)
    recommendation = Column(String, nullable=True)
    notes = Column(String, nullable=True)
    status = Column(String, default="draft", nullable=False)  # draft, submitted, approved
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    employee = relationship("EmployeeMaster")



class JobOpening(Base):
    __tablename__ = "job_openings"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String, nullable=False)
    department = Column(String, nullable=True)
    company_id = Column(Integer, ForeignKey("companies.id"), nullable=True, index=True)
    branch_id = Column(Integer, ForeignKey("branches.id"), nullable=True, index=True)
    status = Column(String, default="open", nullable=False)
    openings_count = Column(Integer, default=1, nullable=False)
    description = Column(String, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    company = relationship("Company")
    branch = relationship("Branch")


class ApplicantTracking(Base):
    __tablename__ = "applicant_tracking"

    id = Column(Integer, primary_key=True, index=True)
    job_opening_id = Column(Integer, ForeignKey("job_openings.id"), nullable=False, index=True)
    full_name = Column(String, nullable=False)
    mobile = Column(String, nullable=True)
    email = Column(String, nullable=True)
    cv_path = Column(String, nullable=True)
    current_stage = Column(String, default="applied", nullable=False)
    rating = Column(Float, default=0, nullable=False)
    notes = Column(String, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    job_opening = relationship("JobOpening")



class EmployeeTraining(Base):
    __tablename__ = "employee_training"

    id = Column(Integer, primary_key=True, index=True)
    employee_id = Column(Integer, ForeignKey("employee_master.id"), nullable=False, index=True)
    training_title = Column(String, nullable=False)
    provider = Column(String, nullable=True)
    training_type = Column(String, nullable=True)  # technical, safety, management, onboarding, other
    start_date = Column(DateTime, nullable=True)
    end_date = Column(DateTime, nullable=True)
    status = Column(String, default="planned", nullable=False)  # planned, in_progress, completed, cancelled
    score = Column(Float, default=0, nullable=False)
    certificate_path = Column(String, nullable=True)
    notes = Column(String, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    employee = relationship("EmployeeMaster")



class AssetMaintenancePlan(Base):
    __tablename__ = "asset_maintenance_plans"

    id = Column(Integer, primary_key=True, index=True)
    asset_name = Column(String, nullable=False)
    fixed_asset_id = Column(Integer, ForeignKey("fixed_assets.id"), nullable=True, index=True)
    company_id = Column(Integer, ForeignKey("companies.id"), nullable=True, index=True)
    branch_id = Column(Integer, ForeignKey("branches.id"), nullable=True, index=True)
    maintenance_type = Column(String, nullable=False)  # preventive, corrective, inspection
    frequency_days = Column(Integer, default=30, nullable=False)
    next_due_date = Column(DateTime, nullable=True)
    assigned_to = Column(String, nullable=True)
    status = Column(String, default="active", nullable=False)  # active, on_hold, closed
    notes = Column(String, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    fixed_asset = relationship("FixedAsset")
    company = relationship("Company")
    branch = relationship("Branch")


class AssetMaintenanceLog(Base):
    __tablename__ = "asset_maintenance_logs"

    id = Column(Integer, primary_key=True, index=True)
    maintenance_plan_id = Column(Integer, ForeignKey("asset_maintenance_plans.id"), nullable=False, index=True)
    performed_date = Column(DateTime, nullable=False)
    technician_name = Column(String, nullable=True)
    cost = Column(Float, default=0, nullable=False)
    result_status = Column(String, default="done", nullable=False)  # done, delayed, issue_found
    notes = Column(String, nullable=True)
    next_due_date = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    maintenance_plan = relationship("AssetMaintenancePlan")



class ContractRecord(Base):
    __tablename__ = "contract_records"

    id = Column(Integer, primary_key=True, index=True)
    contract_type = Column(String, nullable=False)  # customer, supplier, employee, other
    related_id = Column(Integer, nullable=True, index=True)
    contract_number = Column(String, nullable=False, unique=True, index=True)
    title = Column(String, nullable=False)
    start_date = Column(DateTime, nullable=True)
    end_date = Column(DateTime, nullable=True)
    value_amount = Column(Float, default=0, nullable=False)
    status = Column(String, default="draft", nullable=False)  # draft, active, expired, terminated, archived
    renewal_reminder_days = Column(Integer, default=30, nullable=False)
    file_path = Column(String, nullable=True)
    notes = Column(String, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)



class FleetVehicle(Base):
    __tablename__ = "fleet_vehicles"

    id = Column(Integer, primary_key=True, index=True)
    vehicle_code = Column(String, nullable=False, unique=True, index=True)
    plate_number = Column(String, nullable=False, unique=True, index=True)
    model_name = Column(String, nullable=True)
    vehicle_type = Column(String, nullable=True)  # truck, van, car, forklift, bike, other
    company_id = Column(Integer, ForeignKey("companies.id"), nullable=True, index=True)
    branch_id = Column(Integer, ForeignKey("branches.id"), nullable=True, index=True)
    assigned_driver = Column(String, nullable=True)
    status = Column(String, default="active", nullable=False)  # active, maintenance, inactive
    odometer_km = Column(Float, default=0, nullable=False)
    insurance_expiry = Column(DateTime, nullable=True)
    license_expiry = Column(DateTime, nullable=True)
    notes = Column(String, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    company = relationship("Company")
    branch = relationship("Branch")


class FleetFuelLog(Base):
    __tablename__ = "fleet_fuel_logs"

    id = Column(Integer, primary_key=True, index=True)
    vehicle_id = Column(Integer, ForeignKey("fleet_vehicles.id"), nullable=False, index=True)
    log_date = Column(DateTime, nullable=False)
    liters = Column(Float, default=0, nullable=False)
    total_cost = Column(Float, default=0, nullable=False)
    odometer_km = Column(Float, default=0, nullable=False)
    notes = Column(String, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    vehicle = relationship("FleetVehicle")



class BudgetPlan(Base):
    __tablename__ = "budget_plans"

    id = Column(Integer, primary_key=True, index=True)
    budget_name = Column(String, nullable=False)
    company_id = Column(Integer, ForeignKey("companies.id"), nullable=True, index=True)
    branch_id = Column(Integer, ForeignKey("branches.id"), nullable=True, index=True)
    fiscal_year = Column(Integer, nullable=False, index=True)
    category = Column(String, nullable=False)  # sales, purchases, expenses, hr, maintenance, other
    planned_amount = Column(Float, default=0, nullable=False)
    actual_amount = Column(Float, default=0, nullable=False)
    status = Column(String, default="draft", nullable=False)  # draft, approved, closed
    notes = Column(String, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    company = relationship("Company")
    branch = relationship("Branch")



class CostCenter(Base):
    __tablename__ = "cost_centers"

    id = Column(Integer, primary_key=True, index=True)
    code = Column(String, nullable=False, unique=True, index=True)
    name = Column(String, nullable=False)
    company_id = Column(Integer, ForeignKey("companies.id"), nullable=True, index=True)
    branch_id = Column(Integer, ForeignKey("branches.id"), nullable=True, index=True)
    manager_name = Column(String, nullable=True)
    status = Column(String, default="active", nullable=False)  # active, inactive
    notes = Column(String, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    company = relationship("Company")
    branch = relationship("Branch")


class CostCenterEntry(Base):
    __tablename__ = "cost_center_entries"

    id = Column(Integer, primary_key=True, index=True)
    cost_center_id = Column(Integer, ForeignKey("cost_centers.id"), nullable=False, index=True)
    entry_date = Column(DateTime, nullable=False)
    entry_type = Column(String, nullable=False)  # expense, revenue, allocation
    amount = Column(Float, default=0, nullable=False)
    reference_type = Column(String, nullable=True)
    reference_id = Column(Integer, nullable=True)
    description = Column(String, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    cost_center = relationship("CostCenter")



class ProjectBoard(Base):
    __tablename__ = "project_boards"

    id = Column(Integer, primary_key=True, index=True)
    project_code = Column(String, nullable=False, unique=True, index=True)
    project_name = Column(String, nullable=False)
    company_id = Column(Integer, ForeignKey("companies.id"), nullable=True, index=True)
    branch_id = Column(Integer, ForeignKey("branches.id"), nullable=True, index=True)
    owner_name = Column(String, nullable=True)
    status = Column(String, default="active", nullable=False)  # active, on_hold, closed
    start_date = Column(DateTime, nullable=True)
    end_date = Column(DateTime, nullable=True)
    notes = Column(String, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    company = relationship("Company")
    branch = relationship("Branch")


class ProjectTask(Base):
    __tablename__ = "project_tasks"

    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(Integer, ForeignKey("project_boards.id"), nullable=False, index=True)
    title = Column(String, nullable=False)
    stage = Column(String, default="todo", nullable=False)  # todo, in_progress, review, done
    priority = Column(String, default="medium", nullable=False)  # low, medium, high, urgent
    assigned_to = Column(String, nullable=True)
    due_date = Column(DateTime, nullable=True)
    progress_percent = Column(Float, default=0, nullable=False)
    notes = Column(String, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    project = relationship("ProjectBoard")


class SystemNotification(Base):
    __tablename__ = "system_notifications"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True, index=True)
    notification_type = Column(String, nullable=False)
    title = Column(String, nullable=False)
    message = Column(String, nullable=False)
    reference_type = Column(String, nullable=True)
    reference_id = Column(Integer, nullable=True)
    priority = Column(String, default="medium", nullable=False)
    is_read = Column(Boolean, default=False, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    user = relationship("User")


class QualityInspection(Base):
    __tablename__ = "quality_inspections"

    id = Column(Integer, primary_key=True, index=True)
    inspection_code = Column(String, nullable=False, unique=True, index=True)
    inspection_type = Column(String, nullable=False)  # incoming, outgoing, internal, return
    product_id = Column(Integer, ForeignKey("products.id"), nullable=True, index=True)
    warehouse_id = Column(Integer, ForeignKey("warehouses.id"), nullable=True, index=True)
    supplier_id = Column(Integer, ForeignKey("suppliers.id"), nullable=True, index=True)
    customer_id = Column(Integer, ForeignKey("customers.id"), nullable=True, index=True)
    quantity_checked = Column(Float, default=0, nullable=False)
    quantity_passed = Column(Float, default=0, nullable=False)
    quantity_failed = Column(Float, default=0, nullable=False)
    inspector_name = Column(String, nullable=True)
    result_status = Column(String, default="pending", nullable=False)  # pending, passed, failed, partial
    notes = Column(String, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    product = relationship("Product")
    warehouse = relationship("Warehouse")
    supplier = relationship("Supplier")
    customer = relationship("Customer")


class QualityNonConformance(Base):
    __tablename__ = "quality_non_conformances"

    id = Column(Integer, primary_key=True, index=True)
    inspection_id = Column(Integer, ForeignKey("quality_inspections.id"), nullable=False, index=True)
    issue_title = Column(String, nullable=False)
    severity = Column(String, default="medium", nullable=False)  # low, medium, high, critical
    action_required = Column(String, nullable=True)
    status = Column(String, default="open", nullable=False)  # open, under_review, closed
    notes = Column(String, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    inspection = relationship("QualityInspection")


class ReturnRequest(Base):
    __tablename__ = "return_requests"

    id = Column(Integer, primary_key=True, index=True)
    return_code = Column(String, nullable=False, unique=True, index=True)
    return_type = Column(String, nullable=False)  # customer_return, supplier_return
    customer_id = Column(Integer, ForeignKey("customers.id"), nullable=True, index=True)
    supplier_id = Column(Integer, ForeignKey("suppliers.id"), nullable=True, index=True)
    warehouse_id = Column(Integer, ForeignKey("warehouses.id"), nullable=True, index=True)
    status = Column(String, default="draft", nullable=False)  # draft, received, approved, rejected, completed
    reason = Column(String, nullable=True)
    total_amount = Column(Float, default=0, nullable=False)
    notes = Column(String, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    customer = relationship("Customer")
    supplier = relationship("Supplier")
    warehouse = relationship("Warehouse")


class ReturnRequestItem(Base):
    __tablename__ = "return_request_items"

    id = Column(Integer, primary_key=True, index=True)
    return_request_id = Column(Integer, ForeignKey("return_requests.id"), nullable=False, index=True)
    product_id = Column(Integer, ForeignKey("products.id"), nullable=False, index=True)
    quantity = Column(Float, default=0, nullable=False)
    unit_price = Column(Float, default=0, nullable=False)
    line_total = Column(Float, default=0, nullable=False)
    reason = Column(String, nullable=True)

    return_request = relationship("ReturnRequest")
    product = relationship("Product")


class SalesTarget(Base):
    __tablename__ = "sales_targets"

    id = Column(Integer, primary_key=True, index=True)
    target_name = Column(String, nullable=False)
    company_id = Column(Integer, ForeignKey("companies.id"), nullable=True, index=True)
    branch_id = Column(Integer, ForeignKey("branches.id"), nullable=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True, index=True)
    target_period = Column(String, nullable=False)  # monthly, quarterly, yearly
    period_label = Column(String, nullable=False, index=True)
    target_amount = Column(Float, default=0, nullable=False)
    achieved_amount = Column(Float, default=0, nullable=False)
    status = Column(String, default="open", nullable=False)  # open, achieved, missed, closed
    notes = Column(String, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    company = relationship("Company")
    branch = relationship("Branch")
    user = relationship("User")


class CrmOpportunity(Base):
    __tablename__ = "crm_opportunities"

    id = Column(Integer, primary_key=True, index=True)
    opportunity_code = Column(String, nullable=False, unique=True, index=True)
    title = Column(String, nullable=False)
    customer_id = Column(Integer, ForeignKey("customers.id"), nullable=True, index=True)
    company_id = Column(Integer, ForeignKey("companies.id"), nullable=True, index=True)
    branch_id = Column(Integer, ForeignKey("branches.id"), nullable=True, index=True)
    stage = Column(String, default="lead", nullable=False)  # lead, qualified, proposal, negotiation, won, lost
    expected_value = Column(Float, default=0, nullable=False)
    probability_percent = Column(Float, default=0, nullable=False)
    expected_close_date = Column(DateTime, nullable=True)
    owner_name = Column(String, nullable=True)
    source = Column(String, nullable=True)
    notes = Column(String, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    customer = relationship("Customer")
    company = relationship("Company")
    branch = relationship("Branch")


class PurchaseAgreement(Base):
    __tablename__ = "purchase_agreements"

    id = Column(Integer, primary_key=True, index=True)
    agreement_code = Column(String, nullable=False, unique=True, index=True)
    supplier_id = Column(Integer, ForeignKey("suppliers.id"), nullable=False, index=True)
    company_id = Column(Integer, ForeignKey("companies.id"), nullable=True, index=True)
    branch_id = Column(Integer, ForeignKey("branches.id"), nullable=True, index=True)
    start_date = Column(DateTime, nullable=True)
    end_date = Column(DateTime, nullable=True)
    payment_terms = Column(String, nullable=True)
    currency_code = Column(String, nullable=True)
    status = Column(String, default="draft", nullable=False)  # draft, active, expired, closed
    notes = Column(String, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    supplier = relationship("Supplier")
    company = relationship("Company")
    branch = relationship("Branch")


class PurchaseAgreementItem(Base):
    __tablename__ = "purchase_agreement_items"

    id = Column(Integer, primary_key=True, index=True)
    agreement_id = Column(Integer, ForeignKey("purchase_agreements.id"), nullable=False, index=True)
    product_id = Column(Integer, ForeignKey("products.id"), nullable=False, index=True)
    agreed_price = Column(Float, default=0, nullable=False)
    min_qty = Column(Float, default=0, nullable=False)
    lead_time_days = Column(Integer, default=0, nullable=False)
    notes = Column(String, nullable=True)

    agreement = relationship("PurchaseAgreement")
    product = relationship("Product")


class ServiceOrder(Base):
    __tablename__ = "service_orders"

    id = Column(Integer, primary_key=True, index=True)
    service_code = Column(String, nullable=False, unique=True, index=True)
    customer_id = Column(Integer, ForeignKey("customers.id"), nullable=True, index=True)
    company_id = Column(Integer, ForeignKey("companies.id"), nullable=True, index=True)
    branch_id = Column(Integer, ForeignKey("branches.id"), nullable=True, index=True)
    machine_model = Column(String, nullable=True)
    serial_number = Column(String, nullable=True)
    complaint = Column(String, nullable=True)
    diagnosis = Column(String, nullable=True)
    assigned_technician = Column(String, nullable=True)
    status = Column(String, default="open", nullable=False)  # open, in_progress, waiting_parts, completed, delivered, cancelled
    estimated_cost = Column(Float, default=0, nullable=False)
    actual_cost = Column(Float, default=0, nullable=False)
    warranty_status = Column(String, nullable=True)  # in_warranty, out_of_warranty, unknown
    notes = Column(String, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    customer = relationship("Customer")
    company = relationship("Company")
    branch = relationship("Branch")


class ServiceOrderPart(Base):
    __tablename__ = "service_order_parts"

    id = Column(Integer, primary_key=True, index=True)
    service_order_id = Column(Integer, ForeignKey("service_orders.id"), nullable=False, index=True)
    product_id = Column(Integer, ForeignKey("products.id"), nullable=False, index=True)
    quantity = Column(Float, default=0, nullable=False)
    unit_cost = Column(Float, default=0, nullable=False)
    line_total = Column(Float, default=0, nullable=False)
    notes = Column(String, nullable=True)

    service_order = relationship("ServiceOrder")
    product = relationship("Product")


class ServiceOrderLabor(Base):
    __tablename__ = "service_order_labor"

    id = Column(Integer, primary_key=True, index=True)
    service_order_id = Column(Integer, ForeignKey("service_orders.id"), nullable=False, index=True)
    labor_title = Column(String, nullable=False)
    hours = Column(Float, default=0, nullable=False)
    hourly_rate = Column(Float, default=0, nullable=False)
    line_total = Column(Float, default=0, nullable=False)
    technician_name = Column(String, nullable=True)
    notes = Column(String, nullable=True)

    service_order = relationship("ServiceOrder")


class EquipmentSerial(Base):
    __tablename__ = "equipment_serials"

    id = Column(Integer, primary_key=True, index=True)
    serial_number = Column(String, nullable=False, unique=True, index=True)
    machine_model = Column(String, nullable=True)
    customer_id = Column(Integer, ForeignKey("customers.id"), nullable=True, index=True)
    company_id = Column(Integer, ForeignKey("companies.id"), nullable=True, index=True)
    branch_id = Column(Integer, ForeignKey("branches.id"), nullable=True, index=True)
    ownership_status = Column(String, default="active", nullable=False)  # active, sold, in_service, retired
    warranty_start = Column(DateTime, nullable=True)
    warranty_end = Column(DateTime, nullable=True)
    delivery_date = Column(DateTime, nullable=True)
    notes = Column(String, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    customer = relationship("Customer")
    company = relationship("Company")
    branch = relationship("Branch")


class EquipmentInstalledPart(Base):
    __tablename__ = "equipment_installed_parts"

    id = Column(Integer, primary_key=True, index=True)
    equipment_id = Column(Integer, ForeignKey("equipment_serials.id"), nullable=False, index=True)
    product_id = Column(Integer, ForeignKey("products.id"), nullable=False, index=True)
    installed_date = Column(DateTime, nullable=True)
    quantity = Column(Float, default=0, nullable=False)
    source_type = Column(String, nullable=True)  # sale, service_order, manual
    source_id = Column(Integer, nullable=True)
    notes = Column(String, nullable=True)

    equipment = relationship("EquipmentSerial")
    product = relationship("Product")


class DeliveryDispatch(Base):
    __tablename__ = "delivery_dispatches"

    id = Column(Integer, primary_key=True, index=True)
    dispatch_code = Column(String, nullable=False, unique=True, index=True)
    customer_id = Column(Integer, ForeignKey("customers.id"), nullable=True, index=True)
    company_id = Column(Integer, ForeignKey("companies.id"), nullable=True, index=True)
    branch_id = Column(Integer, ForeignKey("branches.id"), nullable=True, index=True)
    warehouse_id = Column(Integer, ForeignKey("warehouses.id"), nullable=True, index=True)
    delivery_address = Column(String, nullable=True)
    scheduled_date = Column(DateTime, nullable=True)
    driver_name = Column(String, nullable=True)
    vehicle_reference = Column(String, nullable=True)
    route_notes = Column(String, nullable=True)
    proof_of_delivery = Column(String, nullable=True)
    status = Column(String, default="planned", nullable=False)  # planned, assigned, in_transit, delivered, failed, cancelled
    total_amount = Column(Float, default=0, nullable=False)
    notes = Column(String, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    customer = relationship("Customer")
    company = relationship("Company")
    branch = relationship("Branch")
    warehouse = relationship("Warehouse")


class DeliveryDispatchItem(Base):
    __tablename__ = "delivery_dispatch_items"

    id = Column(Integer, primary_key=True, index=True)
    dispatch_id = Column(Integer, ForeignKey("delivery_dispatches.id"), nullable=False, index=True)
    product_id = Column(Integer, ForeignKey("products.id"), nullable=False, index=True)
    quantity = Column(Float, default=0, nullable=False)
    unit_price = Column(Float, default=0, nullable=False)
    line_total = Column(Float, default=0, nullable=False)
    notes = Column(String, nullable=True)

    dispatch = relationship("DeliveryDispatch")
    product = relationship("Product")


class RoleProfile(Base):
    __tablename__ = "role_profiles"

    id = Column(Integer, primary_key=True, index=True)
    role_code = Column(String, nullable=False, unique=True, index=True)
    role_name = Column(String, nullable=False)
    description = Column(String, nullable=True)
    company_id = Column(Integer, ForeignKey("companies.id"), nullable=True, index=True)
    branch_id = Column(Integer, ForeignKey("branches.id"), nullable=True, index=True)
    is_active = Column(Boolean, default=True, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    company = relationship("Company")
    branch = relationship("Branch")


class RolePermission(Base):
    __tablename__ = "role_permissions"

    id = Column(Integer, primary_key=True, index=True)
    role_id = Column(Integer, ForeignKey("role_profiles.id"), nullable=False, index=True)
    module_key = Column(String, nullable=False, index=True)
    can_view = Column(Boolean, default=True, nullable=False)
    can_create = Column(Boolean, default=False, nullable=False)
    can_update = Column(Boolean, default=False, nullable=False)
    can_delete = Column(Boolean, default=False, nullable=False)
    notes = Column(String, nullable=True)

    role = relationship("RoleProfile")


class UserRoleAssignment(Base):
    __tablename__ = "user_role_assignments"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    role_id = Column(Integer, ForeignKey("role_profiles.id"), nullable=False, index=True)
    company_id = Column(Integer, ForeignKey("companies.id"), nullable=True, index=True)
    branch_id = Column(Integer, ForeignKey("branches.id"), nullable=True, index=True)
    is_active = Column(Boolean, default=True, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    user = relationship("User")
    role = relationship("RoleProfile")
    company = relationship("Company")
    branch = relationship("Branch")


class InventoryValuationSnapshot(Base):
    __tablename__ = "inventory_valuation_snapshots"

    id = Column(Integer, primary_key=True, index=True)
    snapshot_code = Column(String, nullable=False, unique=True, index=True)
    valuation_method = Column(String, default="moving_average", nullable=False)  # moving_average, fifo_ready
    notes = Column(String, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)


class InventoryValuationItem(Base):
    __tablename__ = "inventory_valuation_items"

    id = Column(Integer, primary_key=True, index=True)
    snapshot_id = Column(Integer, ForeignKey("inventory_valuation_snapshots.id"), nullable=False, index=True)
    product_id = Column(Integer, ForeignKey("products.id"), nullable=False, index=True)
    quantity = Column(Float, default=0, nullable=False)
    unit_cost = Column(Float, default=0, nullable=False)
    total_value = Column(Float, default=0, nullable=False)
    age_bucket = Column(String, nullable=True)  # 0-30, 31-90, 91-180, 181+
    notes = Column(String, nullable=True)

    snapshot = relationship("InventoryValuationSnapshot")
    product = relationship("Product")


class ApprovalInboxItem(Base):
    __tablename__ = "approval_inbox_items"

    id = Column(Integer, primary_key=True, index=True)
    document_type = Column(String, nullable=False, index=True)  # purchase, expense, return, service_order, other
    document_id = Column(Integer, nullable=False, index=True)
    document_code = Column(String, nullable=True)
    requested_by = Column(String, nullable=True)
    assigned_to = Column(String, nullable=True)
    company_id = Column(Integer, ForeignKey("companies.id"), nullable=True, index=True)
    branch_id = Column(Integer, ForeignKey("branches.id"), nullable=True, index=True)
    priority = Column(String, default="medium", nullable=False)  # low, medium, high, urgent
    status = Column(String, default="pending", nullable=False)  # pending, approved, rejected
    remarks = Column(String, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    decision_at = Column(DateTime, nullable=True)

    company = relationship("Company")
    branch = relationship("Branch")


class TechnicianMobileTask(Base):
    __tablename__ = "technician_mobile_tasks"

    id = Column(Integer, primary_key=True, index=True)
    task_code = Column(String, nullable=False, unique=True, index=True)
    service_order_id = Column(Integer, ForeignKey("service_orders.id"), nullable=True, index=True)
    technician_name = Column(String, nullable=False, index=True)
    title = Column(String, nullable=False)
    description = Column(String, nullable=True)
    location_text = Column(String, nullable=True)
    checkin_time = Column(DateTime, nullable=True)
    checkout_time = Column(DateTime, nullable=True)
    status = Column(String, default="assigned", nullable=False)
    completion_notes = Column(String, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    service_order = relationship("ServiceOrder")


class TreasuryAccount(Base):
    __tablename__ = "treasury_accounts"

    id = Column(Integer, primary_key=True, index=True)
    account_code = Column(String, nullable=False, unique=True, index=True)
    account_name = Column(String, nullable=False)
    account_type = Column(String, nullable=False)  # cashbox, bank
    currency_code = Column(String, default="EGP", nullable=False)
    opening_balance = Column(Float, default=0, nullable=False)
    current_balance = Column(Float, default=0, nullable=False)
    company_id = Column(Integer, ForeignKey("companies.id"), nullable=True, index=True)
    branch_id = Column(Integer, ForeignKey("branches.id"), nullable=True, index=True)
    is_active = Column(Boolean, default=True, nullable=False)
    notes = Column(String, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    company = relationship("Company")
    branch = relationship("Branch")


class TreasuryTransaction(Base):
    __tablename__ = "treasury_transactions"

    id = Column(Integer, primary_key=True, index=True)
    transaction_code = Column(String, nullable=False, unique=True, index=True)
    transaction_type = Column(String, nullable=False)  # cash_in, cash_out, transfer
    from_account_id = Column(Integer, ForeignKey("treasury_accounts.id"), nullable=True, index=True)
    to_account_id = Column(Integer, ForeignKey("treasury_accounts.id"), nullable=True, index=True)
    amount = Column(Float, default=0, nullable=False)
    reference_type = Column(String, nullable=True)
    reference_id = Column(Integer, nullable=True)
    description = Column(String, nullable=True)
    created_by = Column(String, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    from_account = relationship("TreasuryAccount", foreign_keys=[from_account_id])
    to_account = relationship("TreasuryAccount", foreign_keys=[to_account_id])

class Lead(Base):
    __tablename__ = "leads"
    id = Column(Integer, primary_key=True, index=True)
    lead_code = Column(String, unique=True, index=True, nullable=False)
    name = Column(String, nullable=False)
    phone = Column(String, nullable=True)
    source = Column(String, nullable=True)
    status = Column(String, default="new", nullable=False)  # new, contacted, qualified, lost, won
    notes = Column(String, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)


class AutomationRule(Base):
    __tablename__ = "automation_rules"

    id = Column(Integer, primary_key=True, index=True)
    rule_code = Column(String, nullable=False, unique=True, index=True)
    rule_name = Column(String, nullable=False)
    trigger_type = Column(String, nullable=False)
    action_type = Column(String, nullable=False)
    is_active = Column(Boolean, default=True, nullable=False)
    notes = Column(String, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)


class AutomationExecutionLog(Base):
    __tablename__ = "automation_execution_logs"

    id = Column(Integer, primary_key=True, index=True)
    rule_id = Column(Integer, ForeignKey("automation_rules.id"), nullable=False, index=True)
    reference_type = Column(String, nullable=True)
    reference_id = Column(Integer, nullable=True)
    status = Column(String, default="success", nullable=False)
    message = Column(String, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    rule = relationship("AutomationRule")


class TaxRate(Base):
    __tablename__ = "tax_rates"
    id = Column(Integer, primary_key=True)
    name = Column(String)
    rate = Column(Float)  # e.g. 14 for 14%

class TaxTransaction(Base):
    __tablename__ = "tax_transactions"
    id = Column(Integer, primary_key=True)
    reference_type = Column(String)
    reference_id = Column(Integer)
    amount = Column(Float)
    tax_amount = Column(Float)
