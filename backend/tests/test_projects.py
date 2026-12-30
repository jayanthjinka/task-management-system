
from datetime import date, datetime, timezone

from sqlalchemy import select

from app.models import Category, Project, Task


def create_project(client, name="Test Project"):
    response = client.post(
        "/projects/",
        json={
            "name": name,
            "description": "Project for testing.",
            "status": "Active",
        },
    )

    assert response.status_code == 201
    return response.json()["id"]


# CREATE PROJECT


def test_create_project_successfully(client):
    response = client.post(
        "/projects/",
        json={
            "name": "New Project",
            "description": "Project description.",
            "start_date": "2026-12-01",
            "deadline": "2027-01-31",
            "status": "Active",
        },
    )

    assert response.status_code == 201
    assert response.json()["name"] == "New Project"
    assert response.json()["description"] == "Project description."
    assert response.json()["start_date"] == "2026-12-01"
    assert response.json()["deadline"] == "2027-01-31"
    assert response.json()["status"] == "Active"


def test_create_project_uses_default_status(client):
    response = client.post(
        "/projects/",
        json={"name": "Default Status Project"},
    )

    assert response.status_code == 201
    assert response.json()["status"] == "Not Started"


def test_create_project_trims_name_and_description(client):
    response = client.post(
        "/projects/",
        json={
            "name": "  Trimmed Project  ",
            "description": "  Project description  ",
        },
    )

    assert response.status_code == 201
    assert response.json()["name"] == "Trimmed Project"
    assert response.json()["description"] == "Project description"


def test_create_project_with_empty_description(client):
    response = client.post(
        "/projects/",
        json={
            "name": "Empty Description Project",
            "description": "   ",
        },
    )

    assert response.status_code == 201
    assert response.json()["description"] is None


def test_create_project_with_whitespace_name_returns_422(client):
    response = client.post(
        "/projects/",
        json={"name": "   "},
    )

    assert response.status_code == 422


def test_create_project_with_invalid_status_returns_422(client):
    response = client.post(
        "/projects/",
        json={
            "name": "Invalid Status Project",
            "status": "Invalid",
        },
    )

    assert response.status_code == 422


def test_create_project_with_duplicate_name_returns_409(client):
    create_project(client, "Duplicate Project")

    response = client.post(
        "/projects/",
        json={"name": "duplicate project"},
    )

    assert response.status_code == 409
    assert response.json() == {
        "detail": "An active project with this name already exists."
    }


def test_create_project_with_deadline_before_start_date_returns_422(client):
    response = client.post(
        "/projects/",
        json={
            "name": "Invalid Date Project",
            "start_date": "2027-01-31",
            "deadline": "2027-01-01",
        },
    )

    assert response.status_code == 422


# LIST PROJECTS


def test_list_projects_returns_active_projects(client):
    create_project(client, "Project One")
    create_project(client, "Project Two")

    response = client.get("/projects/")

    assert response.status_code == 200

    project_names = [project["name"] for project in response.json()]

    assert "Project One" in project_names
    assert "Project Two" in project_names


def test_list_projects_excludes_archived_and_deleted_projects(
    client,
    db_session,
):
    active_project = Project(name="Active Project")

    archived_project = Project(
        name="Archived Project",
        archived_at=datetime.now(timezone.utc),
    )

    deleted_project = Project(
        name="Deleted Project",
        deleted_at=datetime.now(timezone.utc),
    )

    db_session.add_all(
        [active_project, archived_project, deleted_project]
    )
    db_session.commit()

    response = client.get("/projects/")

    assert response.status_code == 200

    project_names = [project["name"] for project in response.json()]

    assert "Active Project" in project_names
    assert "Archived Project" not in project_names
    assert "Deleted Project" not in project_names


# UPDATE PROJECT


def test_update_project_successfully(client):
    project_id = create_project(client)

    response = client.put(
        f"/projects/{project_id}",
        json={
            "name": "Updated Project",
            "description": "Updated description.",
            "start_date": "2026-12-15",
            "deadline": "2027-02-15",
            "status": "On Hold",
        },
    )

    assert response.status_code == 200
    assert response.json()["name"] == "Updated Project"
    assert response.json()["description"] == "Updated description."
    assert response.json()["start_date"] == "2026-12-15"
    assert response.json()["deadline"] == "2027-02-15"
    assert response.json()["status"] == "On Hold"


def test_update_project_with_duplicate_name_returns_409(client):
    project_id = create_project(client, "First Project")
    create_project(client, "Second Project")

    response = client.put(
        f"/projects/{project_id}",
        json={"name": "Second Project"},
    )

    assert response.status_code == 409


def test_update_project_with_same_name_returns_200(client):
    project_id = create_project(client, "Same Project")

    response = client.put(
        f"/projects/{project_id}",
        json={"name": "Same Project"},
    )

    assert response.status_code == 200


def test_update_project_with_invalid_dates_returns_422(client):
    project_id = create_project(client)

    response = client.put(
        f"/projects/{project_id}",
        json={
            "name": "Invalid Updated Project",
            "start_date": "2027-02-01",
            "deadline": "2027-01-01",
        },
    )

    assert response.status_code == 422


def test_update_project_with_invalid_status_returns_422(client):
    project_id = create_project(client)

    response = client.put(
        f"/projects/{project_id}",
        json={
            "name": "Invalid Status Project",
            "status": "Invalid",
        },
    )

    assert response.status_code == 422


def test_update_nonexistent_project_returns_404(client):
    response = client.put(
        "/projects/999",
        json={"name": "Updated Project"},
    )

    assert response.status_code == 404
    assert response.json() == {"detail": "Project not found."}


# DELETE PROJECT


def test_delete_project_moves_project_and_active_tasks_to_recycle_bin(
    client,
    db_session,
):
    project_id = create_project(client)

    category = Category(name="Test Category")
    db_session.add(category)
    db_session.commit()
    db_session.refresh(category)

    active_task = Task(
        title="Active task",
        category_id=category.id,
        project_id=project_id,
    )

    already_deleted_time = datetime(2026, 12, 1, tzinfo=timezone.utc)

    deleted_task = Task(
        title="Previously deleted task",
        category_id=category.id,
        project_id=project_id,
        deleted_at=already_deleted_time,
    )

    db_session.add_all([active_task, deleted_task])
    db_session.commit()

    response = client.delete(f"/projects/{project_id}")

    assert response.status_code == 200
    assert response.json() == {
        "message": "Project and its active tasks moved to the Recycle Bin."
    }

    db_session.expire_all()

    project = db_session.scalar(
        select(Project).where(Project.id == project_id)
    )
    active_task = db_session.scalar(
        select(Task).where(Task.title == "Active task")
    )
    deleted_task = db_session.scalar(
        select(Task).where(Task.title == "Previously deleted task")
    )

    assert project.deleted_at is not None
    assert active_task.deleted_at == project.deleted_at
    assert deleted_task.deleted_at == already_deleted_time


def test_delete_nonexistent_project_returns_404(client):
    response = client.delete("/projects/999")

    assert response.status_code == 404
    assert response.json() == {"detail": "Project not found."}
