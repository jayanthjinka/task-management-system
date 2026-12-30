from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Category, Project, Task
from app.schemas import (
    TaskCreate,
    TaskResponse,
    TaskStatusUpdate,
    TaskUpdate,
)


router = APIRouter(prefix="/tasks", tags=["Tasks"])


def validate_task_relationships(
    db: Session,
    category_id: int,
    project_id: int | None,
):
    category = db.get(Category, category_id)

    if category is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Category not found.",
        )

    if project_id is not None:
        project = db.scalar(
            select(Project).where(
                Project.id == project_id,
                Project.archived_at.is_(None),
                Project.deleted_at.is_(None),
            )
        )

        if project is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Project not found.",
            )


@router.post(
    "/",
    response_model=TaskResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_task(
    task_data: TaskCreate,
    db: Session = Depends(get_db),
):
    validate_task_relationships(
        db,
        task_data.category_id,
        task_data.project_id,
    )

    completed_at = (
        datetime.now(timezone.utc)
        if task_data.status == "Completed"
        else None
    )

    task = Task(
        title=task_data.title,
        description=task_data.description,
        deadline=task_data.deadline,
        status=task_data.status,
        completed_at=completed_at,
        category_id=task_data.category_id,
        project_id=task_data.project_id,
    )

    db.add(task)
    db.commit()
    db.refresh(task)

    return task


@router.get("/", response_model=list[TaskResponse])
def list_tasks(db: Session = Depends(get_db)):
    return db.scalars(
        select(Task)
        .where(Task.deleted_at.is_(None))
        .order_by(
            Task.deadline.asc().nulls_last(),
            Task.created_at.asc(),
            Task.id.asc(),
        )
    ).all()


@router.get("/{task_id}", response_model=TaskResponse)
def get_task(
    task_id: int,
    db: Session = Depends(get_db),
):
    task = db.scalar(
        select(Task).where(
            Task.id == task_id,
            Task.deleted_at.is_(None),
        )
    )

    if task is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Task not found.",
        )

    return task


@router.put("/{task_id}", response_model=TaskResponse)
def update_task(
    task_id: int,
    task_data: TaskUpdate,
    db: Session = Depends(get_db),
):
    task = db.scalar(
        select(Task).where(
            Task.id == task_id,
            Task.deleted_at.is_(None),
        )
    )

    if task is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Task not found.",
        )

    validate_task_relationships(
        db,
        task_data.category_id,
        task_data.project_id,
    )

    task.title = task_data.title
    task.description = task_data.description
    task.deadline = task_data.deadline
    task.category_id = task_data.category_id
    task.project_id = task_data.project_id

    if task_data.status == "Completed":
        if task.status != "Completed" or task.completed_at is None:
            task.completed_at = datetime.now(timezone.utc)
    else:
        task.completed_at = None

    task.status = task_data.status

    db.commit()
    db.refresh(task)

    return task


@router.patch(
    "/{task_id}/status",
    response_model=TaskResponse,
)
def update_task_status(
    task_id: int,
    status_data: TaskStatusUpdate,
    db: Session = Depends(get_db),
):
    task = db.scalar(
        select(Task).where(
            Task.id == task_id,
            Task.deleted_at.is_(None),
        )
    )

    if task is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Task not found.",
        )

    if status_data.status == "Completed":
        if task.status != "Completed" or task.completed_at is None:
            task.completed_at = datetime.now(timezone.utc)
    else:
        task.completed_at = None

    task.status = status_data.status

    db.commit()
    db.refresh(task)

    return task


@router.delete("/{task_id}", status_code=status.HTTP_200_OK)
def delete_task(
    task_id: int,
    db: Session = Depends(get_db),
):
    task = db.scalar(
        select(Task).where(
            Task.id == task_id,
            Task.deleted_at.is_(None),
        )
    )

    if task is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Task not found.",
        )

    task.deleted_at = datetime.now(timezone.utc)

    db.commit()

    return {"message": "Task moved to the Recycle Bin."}
