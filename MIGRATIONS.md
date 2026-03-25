# Alembic Migration Guide

This version introduces an Alembic starter setup so the project can move away from relying only on `Base.metadata.create_all()`.

## Install dependencies
```bash
source venv/bin/activate
pip install -r requirements.txt
```

## Check database URL
Alembic uses:
- `DATABASE_URL` from environment if set
- otherwise `sqlalchemy.url` inside `alembic.ini`

## Run current baseline
```bash
alembic upgrade head
```

## Create a new migration after model changes
```bash
alembic revision --autogenerate -m "describe your change"
```

## Apply migrations
```bash
alembic upgrade head
```

## Roll back one migration
```bash
alembic downgrade -1
```

## Recommended transition path
Right now the app still supports fast startup with `Base.metadata.create_all(...)`.

For production:
1. create a real initial migration
2. verify it on a clean database
3. remove `Base.metadata.create_all(bind=engine)` from `backend/main.py`
4. use Alembic only for schema changes
