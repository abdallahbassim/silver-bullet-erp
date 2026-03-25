# Alembic Setup Starter

This project currently uses `Base.metadata.create_all(...)` for fast setup.

For production-safe schema migrations, use Alembic:

```bash
source venv/bin/activate
pip install alembic
alembic init alembic
```

Set `sqlalchemy.url` in `alembic.ini` to your DATABASE_URL.

In `alembic/env.py`, import your metadata:

```python
from backend.database import Base
from backend import models
target_metadata = Base.metadata
```

Create first migration:

```bash
alembic revision --autogenerate -m "initial"
alembic upgrade head
```

Recommended future workflow:
- remove `Base.metadata.create_all(bind=engine)` from production runtime
- use Alembic for every schema change
