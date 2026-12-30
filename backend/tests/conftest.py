import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.config import settings
from app.database import Base, get_db
from app.main import app as fastapi_app
from app import models

TEST_DATABASE_NAME = "task_management_test_db"

test_engine = create_engine(
    settings.test_database_url,
    pool_pre_ping=True,
)

if test_engine.url.database != TEST_DATABASE_NAME:
    raise RuntimeError(
        "Tests must use the dedicated test database."
    )

TestingSessionLocal = sessionmaker(
    bind=test_engine,
    autoflush=False,
    autocommit=False,
)

@pytest.fixture(scope="session", autouse=True)
def setup_test_database():
    Base.metadata.create_all(bind=test_engine)

    yield

    Base.metadata.drop_all(bind=test_engine)
    test_engine.dispose()

@pytest.fixture
def db_session():
    with test_engine.begin() as connection:
        connection.exec_driver_sql(
            "TRUNCATE TABLE tasks, projects, categories "
            "RESTART IDENTITY CASCADE"
        )

    db = TestingSessionLocal()

    try:
        yield db
    finally:
        db.close()

@pytest.fixture
def client(db_session):
    def override_get_db():
        yield db_session

    fastapi_app.dependency_overrides[get_db] = override_get_db

    try:
        with TestClient(fastapi_app) as test_client:
            yield test_client
    finally:
        fastapi_app.dependency_overrides.clear()
