from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from backend.database import get_db
from backend.dependencies import get_current_user, require_roles
from backend.models import Role, User
from backend.schemas import RoleCreate, RoleResponse, UserCreate, UserResponse
from backend.security import hash_password

router = APIRouter(tags=["Users"])


@router.post("/roles", response_model=RoleResponse)
def create_role(
    role: RoleCreate,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("Admin")),
):
    exists = db.query(Role).filter(Role.name == role.name).first()
    if exists:
        raise HTTPException(status_code=400, detail="Role already exists")

    new_role = Role(**role.model_dump())
    db.add(new_role)
    db.commit()
    db.refresh(new_role)
    return new_role


@router.get("/roles", response_model=list[RoleResponse])
def get_roles(
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("Admin", "Manager")),
):
    return db.query(Role).order_by(Role.id.asc()).all()


@router.post("/users", response_model=UserResponse)
def create_user(
    user: UserCreate,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("Admin")),
):
    exists = db.query(User).filter(User.username == user.username).first()
    if exists:
        raise HTTPException(status_code=400, detail="Username already exists")

    role = db.query(Role).filter(Role.id == user.role_id).first()
    if not role:
        raise HTTPException(status_code=404, detail="Role not found")

    new_user = User(
        username=user.username,
        full_name=user.full_name,
        password_hash=hash_password(user.password),
        role_id=user.role_id,
        preferred_language=user.preferred_language,
        is_active=True,
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    return new_user


@router.get("/users", response_model=list[UserResponse])
def get_users(
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("Admin", "Manager")),
):
    return db.query(User).order_by(User.id.asc()).all()


@router.get("/me", response_model=UserResponse)
def get_me(current_user=Depends(get_current_user)):
    return current_user
