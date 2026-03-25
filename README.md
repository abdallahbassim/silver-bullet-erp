# ERP System v121

This version adds automatic accounting posting.

## New features
- seed default chart of accounts
- auto post sales to receivables and revenue
- auto post purchases to inventory and payables
- auto post treasury transactions
- journal entries list
- improved trial balance page

## New backend endpoints
- `POST /accounting/seed-default-accounts`
- `GET /accounting/journals`
- `POST /accounting/post/sale/{sale_id}`
- `POST /accounting/post/purchase/{purchase_id}`
- `POST /accounting/post/treasury/{transaction_id}`
- `GET /accounting/trial-balance`

## Build
```bash
cd ~
unzip erp_system_v121.zip
cd erp_system_v121
python3 -m venv venv
source venv/bin/activate
pip install --upgrade pip
pip install -r requirements.txt
sudo service postgresql start
export DATABASE_URL=postgresql://erp_user:1234@localhost/erp_db
alembic upgrade head
python -c "from backend.database import Base, engine; import backend.models; Base.metadata.create_all(bind=engine)"
python seed.py
uvicorn backend.main:app --reload
```

Second terminal:
```bash
cd ~/erp_system_v121/frontend
npm install
npm run dev
```
