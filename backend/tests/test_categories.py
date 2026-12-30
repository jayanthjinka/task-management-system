from app.models import Category, Task


def test_list_categories(client):
    response = client.get("/categories/")

    assert response.status_code == 200
    assert response.json() == []


def test_create_category(client):
    response = client.post(
        "/categories/",
        json={"name": "Health"},
    )

    assert response.status_code == 201
    assert response.json()["name"] == "Health"
    assert response.json()["is_default"] is False


def test_create_duplicate_category(client):
    client.post("/categories/", json={"name": "Health"})

    response = client.post(
        "/categories/",
        json={"name": "health"},
    )

    assert response.status_code == 409


def test_update_category(client):
    create_response = client.post(
        "/categories/",
        json={"name": "Health"},
    )

    category_id = create_response.json()["id"]

    response = client.put(
        f"/categories/{category_id}",
        json={"name": "Fitness"},
    )

    assert response.status_code == 200
    assert response.json()["name"] == "Fitness"


def test_update_category_to_duplicate_name(client):
    first = client.post("/categories/", json={"name": "Health"})
    client.post("/categories/", json={"name": "Work"})

    category_id = first.json()["id"]

    response = client.put(
        f"/categories/{category_id}",
        json={"name": "work"},
    )

    assert response.status_code == 409


def test_delete_empty_custom_category(client):
    create_response = client.post(
        "/categories/",
        json={"name": "Health"},
    )

    category_id = create_response.json()["id"]

    response = client.delete(f"/categories/{category_id}")

    assert response.status_code == 204


def test_cannot_delete_default_category(client, db_session):
    category = Category(
        name="Personal",
        is_default=True,
    )
    db_session.add(category)
    db_session.commit()

    response = client.delete(f"/categories/{category.id}")

    assert response.status_code == 400


def test_cannot_delete_category_with_tasks(client, db_session):
    category = Category(
        name="Health",
        is_default=False,
    )
    db_session.add(category)
    db_session.flush()

    task = Task(
        title="Exercise",
        category_id=category.id,
    )
    db_session.add(task)
    db_session.commit()

    response = client.delete(f"/categories/{category.id}")

    assert response.status_code == 409


def test_category_not_found(client):
    response = client.delete("/categories/999")

    assert response.status_code == 404
