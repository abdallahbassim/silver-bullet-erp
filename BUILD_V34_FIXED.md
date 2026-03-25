# ERP System v34 Fixed - Build Steps

From project root:

```bash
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

Frontend in second terminal:

```bash
cd frontend
npm install
npm run dev
```

## Included fixes
- `src/theme.js` renamed to `src/theme.jsx`
- imports updated to use `theme.jsx`
- `backend/main.py` route import block normalized to avoid malformed syntax
```
