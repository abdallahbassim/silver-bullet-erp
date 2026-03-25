from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from backend.audit import log_action
from backend.database import get_db
from backend.dependencies import get_current_user
from backend.models import Branch, Company, ProjectBoard, ProjectTask
from backend.schemas import ProjectBoardCreate, ProjectBoardUpdate, ProjectTaskCreate, ProjectTaskUpdate

router = APIRouter(prefix="/project-boards", tags=["Project Boards"])


@router.get("/projects")
def list_projects(
    status: str | None = None,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    q = db.query(ProjectBoard)
    if status:
        q = q.filter(ProjectBoard.status == status)
    rows = q.order_by(ProjectBoard.id.desc()).all()
    return [
        {
            "id": r.id,
            "project_code": r.project_code,
            "project_name": r.project_name,
            "company_id": r.company_id,
            "branch_id": r.branch_id,
            "owner_name": r.owner_name,
            "status": r.status,
            "start_date": r.start_date.isoformat() if r.start_date else None,
            "end_date": r.end_date.isoformat() if r.end_date else None,
            "notes": r.notes,
            "created_at": r.created_at.isoformat() if r.created_at else None,
        }
        for r in rows
    ]


@router.post("/projects")
def create_project(
    data: ProjectBoardCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    if db.query(ProjectBoard).filter(ProjectBoard.project_code == data.project_code).first():
        raise HTTPException(status_code=400, detail="project_code already exists")
    if data.company_id and not db.query(Company).filter(Company.id == data.company_id).first():
        raise HTTPException(status_code=404, detail="Company not found")
    if data.branch_id and not db.query(Branch).filter(Branch.id == data.branch_id).first():
        raise HTTPException(status_code=404, detail="Branch not found")

    row = ProjectBoard(**data.model_dump(), status="active")
    db.add(row)
    db.commit()
    db.refresh(row)
    log_action(db, getattr(current_user, "username", None), "create", "project_board", row.id, row.project_code)
    db.commit()
    return {"message": "Project created", "id": row.id}


@router.post("/projects/{project_id}/update")
def update_project(
    project_id: int,
    data: ProjectBoardUpdate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    row = db.query(ProjectBoard).filter(ProjectBoard.id == project_id).first()
    if not row:
        raise HTTPException(status_code=404, detail="Project not found")
    payload = data.model_dump(exclude_unset=True)
    for key, value in payload.items():
        setattr(row, key, value)
    db.commit()
    log_action(db, getattr(current_user, "username", None), "update", "project_board", row.id, row.project_code)
    db.commit()
    return {"message": "Project updated", "id": row.id}


@router.get("/tasks")
def list_tasks(
    project_id: int | None = None,
    stage: str | None = None,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    q = db.query(ProjectTask)
    if project_id is not None:
        q = q.filter(ProjectTask.project_id == project_id)
    if stage:
        q = q.filter(ProjectTask.stage == stage)
    rows = q.order_by(ProjectTask.id.desc()).all()
    return [
        {
            "id": r.id,
            "project_id": r.project_id,
            "title": r.title,
            "stage": r.stage,
            "priority": r.priority,
            "assigned_to": r.assigned_to,
            "due_date": r.due_date.isoformat() if r.due_date else None,
            "progress_percent": float(r.progress_percent or 0),
            "notes": r.notes,
            "created_at": r.created_at.isoformat() if r.created_at else None,
        }
        for r in rows
    ]


@router.post("/tasks")
def create_task(
    data: ProjectTaskCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    if not db.query(ProjectBoard).filter(ProjectBoard.id == data.project_id).first():
        raise HTTPException(status_code=404, detail="Project not found")
    row = ProjectTask(**data.model_dump())
    db.add(row)
    db.commit()
    db.refresh(row)
    log_action(db, getattr(current_user, "username", None), "create", "project_task", row.id, row.stage)
    db.commit()
    return {"message": "Task created", "id": row.id}


@router.post("/tasks/{task_id}/update")
def update_task(
    task_id: int,
    data: ProjectTaskUpdate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    row = db.query(ProjectTask).filter(ProjectTask.id == task_id).first()
    if not row:
        raise HTTPException(status_code=404, detail="Task not found")
    payload = data.model_dump(exclude_unset=True)
    for key, value in payload.items():
        setattr(row, key, value)
    db.commit()
    log_action(db, getattr(current_user, "username", None), "update", "project_task", row.id, row.stage)
    db.commit()
    return {"message": "Task updated", "id": row.id}


@router.get("/summary")
def project_summary(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    projects = db.query(ProjectBoard).all()
    tasks = db.query(ProjectTask).all()
    return {
        "projects_count": len(projects),
        "active_projects": sum(1 for p in projects if p.status == "active"),
        "closed_projects": sum(1 for p in projects if p.status == "closed"),
        "tasks_count": len(tasks),
        "todo_count": sum(1 for t in tasks if t.stage == "todo"),
        "in_progress_count": sum(1 for t in tasks if t.stage == "in_progress"),
        "review_count": sum(1 for t in tasks if t.stage == "review"),
        "done_count": sum(1 for t in tasks if t.stage == "done"),
        "average_progress": round(sum(float(t.progress_percent or 0) for t in tasks) / len(tasks), 2) if tasks else 0,
    }
