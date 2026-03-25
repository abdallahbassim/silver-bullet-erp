from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from backend.database import get_db
from backend.dependencies import get_current_user
from backend.models import UserTheme
from backend.schemas import UserThemeResponse, UserThemeSave

router = APIRouter(prefix="/user-theme", tags=["User Theme"])


@router.get("/me", response_model=UserThemeResponse | None)
def get_my_theme(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    row = db.query(UserTheme).filter(UserTheme.user_id == current_user.id).first()
    if not row:
        return None
    return row


@router.post("/me", response_model=UserThemeResponse)
def save_my_theme(
    data: UserThemeSave,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    row = db.query(UserTheme).filter(UserTheme.user_id == current_user.id).first()
    if not row:
        row = UserTheme(user_id=current_user.id)
        db.add(row)

    row.theme_mode = data.theme_mode
    row.active_preset = data.active_preset
    row.theme_data = data.theme_data

    db.commit()
    db.refresh(row)
    return row
