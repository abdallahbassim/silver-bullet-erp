from backend.database import SessionLocal, engine, Base
import backend.models
from backend.models import CompanySetting, Customer, Employee, Product, Role, Supplier, User, Warehouse
from backend.security import hash_password

Base.metadata.create_all(bind=engine)

db = SessionLocal()

defaults = [
    ("admin", "admin123", "Admin", "System Admin"),
    ("manager", "manager123", "Manager", "Branch Manager"),
    ("sales", "sales123", "Sales", "Sales User"),
]

for username, password, role_name, full_name in defaults:
    role = db.query(Role).filter(Role.name == role_name).first()
    if not role:
        role = Role(name=role_name)
        db.add(role)
        db.commit()
        db.refresh(role)

    user = db.query(User).filter(User.username == username).first()
    if not user:
        user = User(
            username=username,
            full_name=full_name,
            password_hash=hash_password(password),
            role_id=role.id,
            is_active=True,
            preferred_language="en" if username != "sales" else "ar",
        )
        db.add(user)
        db.commit()

if not db.query(CompanySetting).first():
    db.add(CompanySetting(
        company_name_en="ERP Spare Parts",
        company_name_ar="نظام قطع الغيار",
        default_language="en",
        currency_code="EGP",
        timezone="Africa/Cairo",
    ))
    db.commit()

if not db.query(Warehouse).first():
    db.add_all([
        Warehouse(name="Main Store", location="Ismailia"),
        Warehouse(name="Cairo Branch", location="Cairo"),
    ])
    db.commit()

if not db.query(Product).first():
    db.add_all([
        Product(part_number="CAT-001", name="Hydraulic Pump", machine_model="CAT320", purchase_price=1000, sale_price=1350, barcode="100001", qr_code="QR-CAT-001"),
        Product(part_number="CAT-002", name="Engine Filter", machine_model="CAT330", purchase_price=250, sale_price=380, barcode="100002", qr_code="QR-CAT-002"),
    ])
    db.commit()

if not db.query(Customer).first():
    db.add_all([
        Customer(name="Ahmed Ali", phone="01000000001"),
        Customer(name="Nile Contractors", phone="01000000002"),
    ])
    db.commit()

if not db.query(Supplier).first():
    db.add_all([
        Supplier(name="CAT Supplier Egypt", phone="01000000003"),
        Supplier(name="Heavy Parts Co", phone="01000000004"),
    ])
    db.commit()

if not db.query(Employee).first():
    db.add_all([
        Employee(full_name="Mohamed Hassan", job_title="Store Manager", department="Operations", branch="Ismailia", base_salary=12000),
        Employee(full_name="Sara Adel", job_title="Sales Rep", department="Sales", branch="Cairo", base_salary=9000),
    ])
    db.commit()

db.close()
print("Seed completed.")


from backend.models import Account

default_accounts = [
    {"code": "1000", "name": "Cash", "account_type": "asset"},
    {"code": "1100", "name": "Inventory", "account_type": "asset"},
    {"code": "1200", "name": "Accounts Receivable", "account_type": "asset"},
    {"code": "2000", "name": "Accounts Payable", "account_type": "liability"},
    {"code": "3000", "name": "Owner Equity", "account_type": "equity"},
    {"code": "4000", "name": "Sales Revenue", "account_type": "revenue"},
    {"code": "5000", "name": "Cost of Goods Sold", "account_type": "expense"},
    {"code": "5100", "name": "Operating Expenses", "account_type": "expense"},
]

for row in default_accounts:
    exists = db.query(Account).filter(Account.code == row["code"]).first()
    if not exists:
        db.add(Account(**row))
db.commit()
print("Default chart of accounts seeded.")


from backend.models import Company, Branch

default_company = db.query(Company).filter(Company.code == "MAIN").first()
if not default_company:
    default_company = Company(name="Main Company", code="MAIN", is_active=True)
    db.add(default_company)
    db.commit()
    db.refresh(default_company)

default_branch = db.query(Branch).filter(Branch.code == "HQ").first()
if not default_branch:
    db.add(Branch(company_id=default_company.id, name="Head Office", code="HQ", address="Main Branch", is_active=True))
    db.commit()

print("Default company/branch seeded.")
