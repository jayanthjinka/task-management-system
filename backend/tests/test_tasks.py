from datetime import datetime, timezone

from sqlalchemy import select

from app.models import Category, Project, Task


def create_category(db_session):
    category = Category(name="Test Category")
    db_session.add(category)
    db_session.commit()
    db_session.refresh(category)

    return category.id


def create_project(client):
    response = client.post(
        "/projects/",
        json={"name": "Test Project"},
    )

    assert response.status_code == 201
    return response.json()["id"]


def create_task(client, category_id, project_id=None):
    response = client.post(
        "/tasks/",
        json={
            "title": "Test Task",
            "description": "Task for testing.",
            "category_id": category_id,
            "project_id": project_id,
        },
    )

    assert response.status_code == 201
    return response.json()["id"]


# CREATE TASK


def test_create_task_successfully(client, db_session):
    category_id = create_category(db_session)
    project_id = create_project(client)

    response = client.post(
        "/tasks/",
        json={
            "title": "Complete Assignment",
            "description": "Finish the database assignment.",
            "deadline": "2027-01-15",
            "status": "Pending",
            "category_id": category_id,
            "project_id": project_id,
        },
    )

    assert response.status_code == 201
    assert response.json()["title"] == "Complete Assignment"
    assert response.json()["description"] == "Finish the database assignment."
    assert response.json()["deadline"] == "2027-01-15"
    assert response.json()["status"] == "Pending"
    assert response.json()["category_id"] == category_id
    assert response.json()["project_id"] == project_id
    assert response.json()["completed_at"] is None


def test_create_task_uses_default_status(client, db_session):
    category_id = create_category(db_session)

    response = client.post(
        "/tasks/",
        json={
            "title": "Default Status Task",
            "category_id": category_id,
        },
    )

    assert response.status_code == 201
    assert response.json()["status"] == "Pending"


def test_create_completed_task_sets_completion_timestamp(
    client,
    db_session,
):
    category_id = create_category(db_session)

    response = client.post(
        "/tasks/",
        json={
            "title": "Completed Task",
            "category_id": category_id,
            "status": "Completed",
        },
    )

    assert response.status_code == 201
    assert response.json()["completed_at"] is not None


def test_create_task_trims_title_and_description(client, db_session):
    category_id = create_category(db_session)

    response = client.post(
        "/tasks/",
        json={
            "title": "  Trimmed Task  ",
            "description": "  Task description  ",
            "category_id": category_id,
        },
    )

    assert response.status_code == 201
    assert response.json()["title"] == "Trimmed Task"
    assert response.json()["description"] == "Task description"


def test_create_task_with_whitespace_title_returns_422(
    client,
    db_session,
):
    category_id = create_category(db_session)

    response = client.post(
        "/tasks/",
        json={
            "title": "   ",
            "category_id": category_id,
        },
    )

    assert response.status_code == 422


def test_create_task_with_invalid_status_returns_422(
    client,
    db_session,
):
    category_id = create_category(db_session)

    response = client.post(
        "/tasks/",
        json={
            "title": "Invalid Task",
            "category_id": category_id,
            "status": "Invalid",
        },
    )

    assert response.status_code == 422


def test_create_task_with_nonexistent_category_returns_404(client):
    response = client.post(
        "/tasks/",
        json={
            "title": "Invalid Category Task",
            "category_id": 999,
        },
    )

    assert response.status_code == 404
    assert response.json() == {"detail": "Category not found."}


def test_create_task_with_nonexistent_project_returns_404(
    client,
    db_session,
):
    category_id = create_category(db_session)

    response = client.post(
        "/tasks/",
        json={
            "title": "Invalid Project Task",
            "category_id": category_id,
            "project_id": 999,
        },
    )

    assert response.status_code == 404
    assert response.json() == {"detail": "Project not found."}


# LIST TASKS


def test_list_tasks_returns_active_tasks(client, db_session):
    category_id = create_category(db_session)

    create_task(client, category_id)

    response = client.get("/tasks/")

    assert response.status_code == 200
    assert len(response.json()) == 1
    assert response.json()[0]["title"] == "Test Task"


def test_list_tasks_excludes_deleted_tasks(client, db_session):
    category_id = create_category(db_session)
    task_id = create_task(client, category_id)

    client.delete(f"/tasks/{task_id}")

    response = client.get("/tasks/")

    assert response.status_code == 200
    assert response.json() == []


# GET TASK


def test_get_task_successfully(client, db_session):
    category_id = create_category(db_session)
    task_id = create_task(client, category_id)

    response = client.get(f"/tasks/{task_id}")

    assert response.status_code == 200
    assert response.json()["id"] == task_id
    assert response.json()["title"] == "Test Task"


def test_get_nonexistent_task_returns_404(client):
    response = client.get("/tasks/999")

    assert response.status_code == 404
    assert response.json() == {"detail": "Task not found."}


# UPDATE TASK


def test_update_task_successfully(client, db_session):
    category_id = create_category(db_session)
    project_id = create_project(client)
    task_id = create_task(client, category_id)

    response = client.put(
        f"/tasks/{task_id}",
        json={
            "title": "Updated Task",
            "description": "Updated description.",
            "deadline": "2027-02-15",
            "status": "In Progress",
            "category_id": category_id,
            "project_id": project_id,
        },
    )

    assert response.status_code == 200
    assert response.json()["title"] == "Updated Task"
    assert response.json()["description"] == "Updated description."
    assert response.json()["deadline"] == "2027-02-15"
    assert response.json()["status"] == "In Progress"
    assert response.json()["project_id"] == project_id
    assert response.json()["completed_at"] is None


def test_update_task_with_nonexistent_category_returns_404(
    client,
    db_session,
):
    category_id = create_category(db_session)
    task_id = create_task(client, category_id)

    response = client.put(
        f"/tasks/{task_id}",
        json={
            "title": "Updated Task",
            "category_id": 999,
        },
    )

    assert response.status_code == 404
    assert response.json() == {"detail": "Category not found."}


def test_update_task_with_nonexistent_project_returns_404(
    client,
    db_session,
):
    category_id = create_category(db_session)
    task_id = create_task(client, category_id)

    response = client.put(
        f"/tasks/{task_id}",
        json={
            "title": "Updated Task",
            "category_id": category_id,
            "project_id": 999,
        },
    )

    assert response.status_code == 404
    assert response.json() == {"detail": "Project not found."}


def test_update_nonexistent_task_returns_404(client, db_session):
    category_id = create_category(db_session)

    response = client.put(
        "/tasks/999",
        json={
            "title": "Updated Task",
            "category_id": category_id,
        },
    )

    assert response.status_code == 404
    assert response.json() == {"detail": "Task not found."}


def test_update_completed_task_preserves_completion_timestamp(
    client,
    db_session,
):
    category_id = create_category(db_session)

    task_id = create_task(client, category_id)

    response = client.patch(
        f"/tasks/{task_id}/status",
        json={"status": "Completed"},
    )

    assert response.status_code == 200
    completed_at = response.json()["completed_at"]

    response = client.put(
        f"/tasks/{task_id}",
        json={
            "title": "Updated Completed Task",
            "category_id": category_id,
            "status": "Completed",
        },
    )

    assert response.status_code == 200
    assert response.json()["completed_at"] == completed_at


# UPDATE TASK STATUS


def test_update_task_status_to_completed(client, db_session):
    category_id = create_category(db_session)
    task_id = create_task(client, category_id)

    response = client.patch(
        f"/tasks/{task_id}/status",
        json={"status": "Completed"},
    )

    assert response.status_code == 200
    assert response.json()["status"] == "Completed"
    assert response.json()["completed_at"] is not None

def test_update_completed_task_status_preserves_completion_timestamp(
    client,
    db_session,
):
    category_id = create_category(db_session)
    task_id = create_task(client, category_id)

    first_response = client.patch(
        f"/tasks/{task_id}/status",
        json={"status": "Completed"},
    )

    original_completed_at = first_response.json()["completed_at"]

    second_response = client.patch(
        f"/tasks/{task_id}/status",
        json={"status": "Completed"},
    )

    assert second_response.status_code == 200
    assert second_response.json()["status"] == "Completed"
    assert second_response.json()["completed_at"] == original_completed_at

def test_reopen_completed_task_clears_completion_timestamp(
    client,
    db_session,
):
    category_id = create_category(db_session)
    task_id = create_task(client, category_id)

    client.patch(
        f"/tasks/{task_id}/status",
        json={"status": "Completed"},
    )

    response = client.patch(
        f"/tasks/{task_id}/status",
        json={"status": "In Progress"},
    )

    assert response.status_code == 200
    assert response.json()["status"] == "In Progress"
    assert response.json()["completed_at"] is None


def test_update_task_with_invalid_status_returns_422(
    client,
    db_session,
):
    category_id = create_category(db_session)
    task_id = create_task(client, category_id)

    response = client.patch(
        f"/tasks/{task_id}/status",
        json={"status": "Invalid"},
    )

    assert response.status_code == 422


def test_update_nonexistent_task_status_returns_404(client):
    response = client.patch(
        "/tasks/999/status",
        json={"status": "Completed"},
    )

    assert response.status_code == 404
    assert response.json() == {"detail": "Task not found."}


# DELETE TASK


def test_delete_task_moves_task_to_recycle_bin(client, db_session):
    category_id = create_category(db_session)
    task_id = create_task(client, category_id)

    response = client.delete(f"/tasks/{task_id}")

    assert response.status_code == 200
    assert response.json() == {
        "message": "Task moved to the Recycle Bin."
    }

    db_session.expire_all()

    task = db_session.scalar(
        select(Task).where(Task.id == task_id)
    )

    assert task.deleted_at is not None


def test_delete_nonexistent_task_returns_404(client):
    response = client.delete("/tasks/999")

    assert response.status_code == 404
    assert response.json() == {"detail": "Task not found."}
