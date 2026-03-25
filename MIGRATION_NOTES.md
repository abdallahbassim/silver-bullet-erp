# v101 Migration Hardening Notes

## Goal
Reduce schema drift between environments and move toward stable Alembic-based upgrades.

## Recommended workflow
```bash
alembic revision --autogenerate -m "describe change"
alembic upgrade head
```

## Current project guidance
- `Base.metadata.create_all(bind=engine)` is still available as a safety net.
- Future schema changes should be added as new Alembic revision files.
- Avoid manual production schema edits unless absolutely necessary.

## Helpful checks
```bash
alembic current
alembic history
alembic upgrade head
```
