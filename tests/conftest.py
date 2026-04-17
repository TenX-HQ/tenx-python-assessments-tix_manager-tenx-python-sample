import os

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

# Use SQLite in-memory for tests so no Postgres needed
TEST_DB_URL = os.environ.get("TEST_DATABASE_URL", "sqlite:///./test_ticketmanager.db")


@pytest.fixture(scope="session")
def engine():
    eng = create_engine(
        TEST_DB_URL,
        connect_args={"check_same_thread": False} if "sqlite" in TEST_DB_URL else {},
    )
    return eng


@pytest.fixture
def db_session(engine, monkeypatch):
    from app import database as db_module
    from app.database import Base

    # Point the app at the test engine
    monkeypatch.setattr(db_module, "engine", engine)
    TestSession = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    monkeypatch.setattr(db_module, "SessionLocal", TestSession)

    Base.metadata.create_all(bind=engine)
    session = TestSession()
    try:
        yield session
    finally:
        session.close()
        Base.metadata.drop_all(bind=engine)


@pytest.fixture
def client(db_session):
    from app.main import app

    with TestClient(app) as c:
        yield c
