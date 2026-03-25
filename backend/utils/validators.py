def require_positive(value, field):
    if value is None:
        return
    if float(value) < 0:
        raise ValueError(f"{field} must be >= 0")

def require_not_empty(value, field):
    if not value or str(value).strip() == "":
        raise ValueError(f"{field} is required")

def safe_float(value, default=0):
    try:
        return float(value)
    except Exception:
        return default
