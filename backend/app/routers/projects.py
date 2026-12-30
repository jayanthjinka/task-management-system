from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session
from app.database import get_db
from app.models import Project, Task
from app.schemas import ProjectCreate, ProjectResponse, ProjectUpdate

router = APIRouter(prefix="/projects", tags=["Projects"])

@router.post(
    "/",
    response_model=ProjectResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_project(
    project_data: ProjectCreate,
    db: Session = Depends(get_db),
):
    if (
        project_data.start_date is not None
        and project_data.deadline is not None
        and project_data.deadline < project_data.start_date
    ):
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Project deadline cannot be before its start date.",
        )

    existing_project = db.scalar(
        select(Project).where(
            func.lower(Project.name) == project_data.name.lower(),
            Project.archived_at.is_(None),
            Project.deleted_at.is_(None),
        )
    )

    if existing_project:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An active project with this name already exists.",
        )

    project = Project(
        name=project_data.name,
        description=project_data.description,
        start_date=project_data.start_date,
        deadline=project_data.deadline,
        status=project_data.status,
    )

    db.add(project)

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

@router.get("/", response_model=list[ProjectResponse])
def list_projects(db: Session = Depends(get_db)):
    return db.scalars(
        select(Project)
        .where(
            Project.archived_at.is_(None),
            Project.deleted_at.is_(None),
        )
        .order_by(Project.created_at.desc(), Project.id.desc())
    ).all()

@router.put("/{project_id}", response_model=ProjectResponse)
def update_project(
    project_id: int,
    project_data: ProjectUpdate,
    db: Session = Depends(get_db),
):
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

    if (
        project_data.start_date is not None
        and project_data.deadline is not None
        and project_data.deadline < project_data.start_date
    ):
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Project deadline cannot be before its start date.",
        )

    existing_project = db.scalar(
        select(Project).where(
            func.lower(Project.name) == project_data.name.lower(),
            Project.id != project_id,
            Project.archived_at.is_(None),
            Project.deleted_at.is_(None),
        )
    )

    if existing_project:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An active project with this name already exists.",
        )

    project.name = project_data.name
    project.description = project_data.description
    project.start_date = project_data.start_date
    project.deadline = project_data.deadline
    project.status = project_data.status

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

@router.delete("/{project_id}", status_code=status.HTTP_200_OK)
def delete_project(
    project_id: int,
    db: Session = Depends(get_db),
):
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

    deletion_time = datetime.now(timezone.utc)

    project.deleted_at = deletion_time

    db.query(Task).filter(
        Task.project_id == project_id,
        Task.deleted_at.is_(None),
    ).update(
        {Task.deleted_at: deletion_time},
        synchronize_session=False,
    )

    db.commit()

    return {"message": "Project and its active tasks moved to the Recycle Bin."}
