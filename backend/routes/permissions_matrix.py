from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from backend.audit import log_action
from backend.database import get_db
from backend.dependencies import get_current_user
from backend.models import (
    Branch,
    Company,
    RolePermission,
    RoleProfile,
    User,
    UserRoleAssignment,
)
from backend.schemas import (
    RoleProfileCreate,
    RoleProfileUpdate,
    UserRoleAssignmentCreate,
    UserRoleAssignmentUpdate,
)

router = APIRouter(prefix="/permissions-matrix", tags=["Permissions Matrix"])


@router.get("/roles")
def list_roles(
    active_only: bool = False,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    q = db.query(RoleProfile)
    if active_only:
        q = q.filter(RoleProfile.is_active == True)
    rows = q.order_by(RoleProfile.id.desc()).all()
    perms = db.query(RolePermission).all()
    by_role = {}
    for p in perms:
        by_role.setdefault(p.role_id, []).append(p)

    return [
        {
            "id": r.id,
            "role_code": r.role_code,
            "role_name": r.role_name,
            "description": r.description,
            "company_id": r.company_id,
            "branch_id": r.branch_id,
            "is_active": r.is_active,
            "created_at": r.created_at.isoformat() if r.created_at else None,
            "permissions": [
                {
                    "id": x.id,
                    "module_key": x.module_key,
                    "can_view": x.can_view,
                    "can_create": x.can_create,
                    "can_update": x.can_update,
                    "can_delete": x.can_delete,
                    "notes": x.notes,
                }
                for x in by_role.get(r.id, [])
            ],
        }
        for r in rows
    ]


@router.post("/roles")
def create_role(
    data: RoleProfileCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    if db.query(RoleProfile).filter(RoleProfile.role_code == data.role_code).first():
        raise HTTPException(status_code=400, detail="role_code already exists")
    if data.company_id and not db.query(Company).filter(Company.id == data.company_id).first():
        raise HTTPException(status_code=404, detail="Company not found")
    if data.branch_id and not db.query(Branch).filter(Branch.id == data.branch_id).first():
        raise HTTPException(status_code=404, detail="Branch not found")

    row = RoleProfile(
        role_code=data.role_code,
        role_name=data.role_name,
        description=data.description,
        company_id=data.company_id,
        branch_id=data.branch_id,
        is_active=True,
    )
    db.add(row)
    db.flush()

    for perm in data.permissions:
        db.add(RolePermission(
            role_id=row.id,
            module_key=perm.module_key,
            can_view=perm.can_view,
            can_create=perm.can_create,
            can_update=perm.can_update,
            can_delete=perm.can_delete,
            notes=perm.notes,
        ))

    db.commit()
    db.refresh(row)
    log_action(db, getattr(current_user, "username", None), "create", "role_profile", row.id, row.role_code)
    db.commit()
    return {"message": "Role created", "id": row.id}


@router.post("/roles/{role_id}/update")
def update_role(
    role_id: int,
    data: RoleProfileUpdate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    row = db.query(RoleProfile).filter(RoleProfile.id == role_id).first()
    if not row:
        raise HTTPException(status_code=404, detail="Role not found")
    payload = data.model_dump(exclude_unset=True)
    for key, value in payload.items():
        setattr(row, key, value)
    db.commit()
    log_action(db, getattr(current_user, "username", None), "update", "role_profile", row.id, row.role_code)
    db.commit()
    return {"message": "Role updated", "id": row.id}


@router.get("/assignments")
def list_assignments(
    active_only: bool = False,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    q = db.query(UserRoleAssignment)
    if active_only:
        q = q.filter(UserRoleAssignment.is_active == True)
    rows = q.order_by(UserRoleAssignment.id.desc()).all()
    return [
        {
            "id": r.id,
            "user_id": r.user_id,
            "role_id": r.role_id,
            "company_id": r.company_id,
            "branch_id": r.branch_id,
            "is_active": r.is_active,
            "created_at": r.created_at.isoformat() if r.created_at else None,
        }
        for r in rows
    ]


@router.post("/assignments")
def create_assignment(
    data: UserRoleAssignmentCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    if not db.query(User).filter(User.id == data.user_id).first():
        raise HTTPException(status_code=404, detail="User not found")
    if not db.query(RoleProfile).filter(RoleProfile.id == data.role_id).first():
        raise HTTPException(status_code=404, detail="Role not found")
    if data.company_id and not db.query(Company).filter(Company.id == data.company_id).first():
        raise HTTPException(status_code=404, detail="Company not found")
    if data.branch_id and not db.query(Branch).filter(Branch.id == data.branch_id).first():
        raise HTTPException(status_code=404, detail="Branch not found")

    row = UserRoleAssignment(
        user_id=data.user_id,
        role_id=data.role_id,
        company_id=data.company_id,
        branch_id=data.branch_id,
        is_active=True,
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    log_action(db, getattr(current_user, "username", None), "create", "user_role_assignment", row.id, str(row.user_id))
    db.commit()
    return {"message": "Assignment created", "id": row.id}


@router.post("/assignments/{assignment_id}/update")
def update_assignment(
    assignment_id: int,
    data: UserRoleAssignmentUpdate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    row = db.query(UserRoleAssignment).filter(UserRoleAssignment.id == assignment_id).first()
    if not row:
        raise HTTPException(status_code=404, detail="Assignment not found")
    payload = data.model_dump(exclude_unset=True)
    for key, value in payload.items():
        setattr(row, key, value)
    db.commit()
    log_action(db, getattr(current_user, "username", None), "update", "user_role_assignment", row.id, str(row.user_id))
    db.commit()
    return {"message": "Assignment updated", "id": row.id}


@router.get("/summary")
def permissions_summary(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    roles = db.query(RoleProfile).all()
    perms = db.query(RolePermission).all()
    assignments = db.query(UserRoleAssignment).all()
    return {
        "roles_count": len(roles),
        "active_roles_count": sum(1 for r in roles if r.is_active),
        "permissions_count": len(perms),
        "assignments_count": len(assignments),
        "active_assignments_count": sum(1 for a in assignments if a.is_active),
        "unique_modules_count": len(set(p.module_key for p in perms)),
    }
