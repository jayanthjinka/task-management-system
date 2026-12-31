
from app.models import Category


def create_category(db_session):
    category = Category(name="Test Category")
    db_session.add(category)
    db_session.commit()
    db_session.refresh(category)
    return category.id


def create_project(client, name="Test Project"):
    response = client.post(
        "/projects/",
        json={"name": name},
    )
    assert response.status_code == 201
    return response.json()["id"]


def create_task(client, category_id, project_id=None, title="Test Task"):
    response = client.post(
        "/tasks/",
        json={
            "title": title,
            "category_id": category_id,
            "project_id": project_id,
        },
    )
    assert response.status_code == 201
    return response.json()["id"]


def test_list_deleted_items(client, db_session):
    category_id = create_category(db_session)
    project_id = create_project(client)
    task_id = create_task(client, category_id, project_id)

    client.delete(f"/tasks/{task_id}")
    client.delete(f"/projects/{project_id}")

    response = client.get("/recycle-bin/")

    assert response.status_code == 200
    data = response.json()

    assert len(data["tasks"]) == 1
    assert len(data["projects"]) == 1
    assert data["tasks"][0]["id"] == task_id
    assert data["projects"][0]["id"] == project_id


def test_restore_deleted_task(client, db_session):
    category_id = create_category(db_session)
    task_id = create_task(client, category_id)

    client.delete(f"/tasks/{task_id}")

    response = client.post(
        f"/recycle-bin/tasks/{task_id}/restore"
    )

    assert response.status_code == 200
    assert response.json()["id"] == task_id
    assert response.json()["deleted_at"] is None

    active_tasks = client.get("/tasks/").json()
    assert any(task["id"] == task_id for task in active_tasks)


def test_restore_task_fails_when_project_is_deleted(client, db_session):
    category_id = create_category(db_session)
    project_id = create_project(client)
    task_id = create_task(client, category_id, project_id)

    client.delete(f"/projects/{project_id}")

    response = client.post(
        f"/recycle-bin/tasks/{task_id}/restore"
    )

    assert response.status_code == 409


def test_restore_project_and_its_tasks(client, db_session):
    category_id = create_category(db_session)
    project_id = create_project(client)
    task_id = create_task(client, category_id, project_id)

    client.delete(f"/projects/{project_id}")

    response = client.post(
        f"/recycle-bin/projects/{project_id}/restore"
    )

    assert response.status_code == 200
    assert response.json()["id"] == project_id
    assert response.json()["deleted_at"] is None

    active_tasks = client.get("/tasks/").json()
    assert any(task["id"] == task_id for task in active_tasks)


def test_project_restore_does_not_restore_independently_deleted_task(
    client,
    db_session,
):
    category_id = create_category(db_session)
    project_id = create_project(client)

    independently_deleted_task_id = create_task(
        client,
        category_id,
        project_id,
        "Independently Deleted Task",
    )
    active_task_id = create_task(
        client,
        category_id,
        project_id,
        "Active Task",
    )

    client.delete(f"/tasks/{independently_deleted_task_id}")
    client.delete(f"/projects/{project_id}")

    response = client.post(
        f"/recycle-bin/projects/{project_id}/restore"
    )

    assert response.status_code == 200

    active_tasks = client.get("/tasks/").json()
    active_task_ids = {task["id"] for task in active_tasks}

    assert active_task_id in active_task_ids
    assert independently_deleted_task_id not in active_task_ids


def test_permanently_delete_task(client, db_session):
    category_id = create_category(db_session)
    task_id = create_task(client, category_id)

    client.delete(f"/tasks/{task_id}")

    response = client.delete(
        f"/recycle-bin/tasks/{task_id}/permanent"
    )

    assert response.status_code == 200

    deleted_items = client.get("/recycle-bin/").json()
    assert all(task["id"] != task_id for task in deleted_items["tasks"])


def test_permanently_delete_project_and_its_tasks(client, db_session):
    category_id = create_category(db_session)
    project_id = create_project(client)
    task_id = create_task(client, category_id, project_id)

    client.delete(f"/projects/{project_id}")

    response = client.delete(
        f"/recycle-bin/projects/{project_id}/permanent"
    )

    assert response.status_code == 200

    deleted_items = client.get("/recycle-bin/").json()

    assert all(
        project["id"] != project_id
        for project in deleted_items["projects"]
    )
    assert all(
        task["id"] != task_id
        for task in deleted_items["tasks"]
    )


def test_restore_missing_task_returns_404(client):
    response = client.post("/recycle-bin/tasks/999999/restore")
    assert response.status_code == 404


def test_restore_missing_project_returns_404(client):
    response = client.post("/recycle-bin/projects/999999/restore")
    assert response.status_code == 404
