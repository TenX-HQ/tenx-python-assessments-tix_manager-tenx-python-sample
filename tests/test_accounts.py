"""Tests for /api/accounts endpoints."""

from datetime import datetime


def _make_account(db_session, **kwargs):
    from app.models import Account

    defaults = dict(
        full_name="Test User",
        email="test@example.com",
        company_name="Acme Corp",
        segment="smb",
        health_status="healthy",
        created_at=datetime.utcnow(),
    )
    defaults.update(kwargs)
    acc = Account(**defaults)
    db_session.add(acc)
    db_session.commit()
    db_session.refresh(acc)
    return acc


def test_list_accounts_empty(client):
    r = client.get("/api/accounts")
    assert r.status_code == 200
    assert r.json() == []


def test_list_accounts_returns_created(client, db_session):
    _make_account(db_session, email="a@a.com")
    _make_account(db_session, email="b@b.com", full_name="Jane Doe")
    r = client.get("/api/accounts")
    assert r.status_code == 200
    assert len(r.json()) == 2


def test_list_accounts_filter_segment(client, db_session):
    _make_account(db_session, email="smb@x.com", segment="smb")
    _make_account(db_session, email="ent@x.com", segment="enterprise")
    r = client.get("/api/accounts?segment=smb")
    assert r.status_code == 200
    data = r.json()
    assert len(data) == 1
    assert data[0]["segment"] == "smb"


def test_list_accounts_filter_health(client, db_session):
    _make_account(db_session, email="h@x.com", health_status="healthy")
    _make_account(db_session, email="r@x.com", health_status="at-risk")
    r = client.get("/api/accounts?health_status=at-risk")
    assert r.status_code == 200
    data = r.json()
    assert len(data) == 1
    assert data[0]["health_status"] == "at-risk"


def test_list_accounts_pagination(client, db_session):
    for i in range(5):
        _make_account(db_session, email=f"u{i}@x.com")
    r = client.get("/api/accounts?limit=2&skip=0")
    assert r.status_code == 200
    assert len(r.json()) == 2
    r2 = client.get("/api/accounts?limit=2&skip=2")
    assert len(r2.json()) == 2


def test_get_account_returns_detail(client, db_session):
    from app.models import Note, Ticket

    acc = _make_account(db_session, email="detail@x.com")
    note = Note(account_id=acc.id, content="test note", created_at=datetime.utcnow())
    ticket = Ticket(
        account_id=acc.id,
        title="Test ticket",
        description="desc",
        status="open",
        priority="low",
        created_at=datetime.utcnow(),
    )
    db_session.add_all([note, ticket])
    db_session.commit()

    r = client.get(f"/api/accounts/{acc.id}")
    assert r.status_code == 200
    data = r.json()
    assert data["id"] == acc.id
    assert len(data["notes"]) == 1
    assert data["notes"][0]["content"] == "test note"
    assert len(data["tickets"]) == 1
    assert data["tickets"][0]["title"] == "Test ticket"


def test_get_account_not_found(client):
    r = client.get("/api/accounts/99999")
    assert r.status_code == 404


def test_account_response_shape(client, db_session):
    acc = _make_account(db_session, email="shape@x.com")
    r = client.get(f"/api/accounts/{acc.id}")
    data = r.json()
    for field in ["id", "full_name", "email", "company_name", "segment", "health_status", "created_at"]:
        assert field in data, f"Missing field: {field}"
