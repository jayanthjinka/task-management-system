from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Project, Task
from app.schemas import ProjectResponse, TaskResponse


router = APIRouter(prefix="/recycle-bin", tags=["Recycle Bin"])


@router.get("/")
def list_deleted_items(db: Session = Depends(get_db)):
    tasks = db.scalars(
        select(Task)
        .where(Task.deleted_at.is_not(None))
        .order_by(Task.deleted_at.desc(), Task.id.desc())
    ).all()

    projects = db.scalars(
        select(Project)
        .where(Project.deleted_at.is_not(None))
        .order_by(Project.deleted_at.desc(), Project.id.desc())
    ).all()

    return {
        "tasks": [
            TaskResponse.model_validate(task).model_dump(mode="json")
            for task in tasks
        ],
        "projects": [
            ProjectResponse.model_validate(project).model_dump(mode="json")
            for project in projects
        ],
    }


@router.post("/tasks/{task_id}/restore", response_model=TaskResponse)
def restore_task(task_id: int, db: Session = Depends(get_db)):
    task = db.scalar(
        select(Task).where(
            Task.id == task_id,
            Task.deleted_at.is_not(None),
        )
    )

    if task is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Deleted task not found.",
        )

    if task.project_id is not None:
        project = db.get(Project, task.project_id)

        if project is not None and (
            project.deleted_at is not None
            or project.archived_at is not None
        ):
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Restore the project before restoring this task.",
            )

    task.deleted_at = None
    db.commit()
    db.refresh(task)

    return task


@router.delete("/tasks/{task_id}/permanent")
def permanently_delete_task(task_id: int, db: Session = Depends(get_db)):
    task = db.scalar(
        select(Task).where(
            Task.id == task_id,
            Task.deleted_at.is_not(None),
        )
    )

    if task is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Deleted task not found.",
        )

    db.delete(task)
    db.commit()

    return {"message": "Task permanently deleted."}


@router.post("/projects/{project_id}/restore", response_model=ProjectResponse)
def restore_project(project_id: int, db: Session = Depends(get_db)):
    project = db.scalar(
        select(Project).where(
            Project.id == project_id,
            Project.deleted_at.is_not(None),
        )
    )

    if project is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Deleted project not found.",
        )

    existing_project = db.scalar(
        select(Project).where(
            func.lower(Project.name) == project.name.lower(),
            Project.id != project.id,
            Project.archived_at.is_(None),
            Project.deleted_at.is_(None),
        )
    )

    if existing_project is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An active project with this name already exists.",
        )

    original_deleted_at = project.deleted_at
    project.deleted_at = None

    db.query(Task).filter(
        Task.project_id == project_id,
        Task.deleted_at == original_deleted_at,
    ).update(
        {Task.deleted_at: None},
        synchronize_session=False,
    )

    try:
        db.commit()
        db.refresh(project)
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An active project with this name already exists.",
        )

    return project


@router.delete("/projects/{project_id}/permanent")
def permanently_delete_project(
    project_id: int,
    db: Session = Depends(get_db),
):
    project = db.scalar(
        select(Project).where(
            Project.id == project_id,
            Project.deleted_at.is_not(None),
        )
    )

    if project is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Deleted project not found.",
        )

    db.delete(project)
    db.commit()

    return {
        "message": "Project and its associated tasks permanently deleted."
    }
