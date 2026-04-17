"""Tests for /api/tickets endpoint."""

from datetime import datetime


def _make_account(db_session, email="acct@x.com"):
    from app.models import Account

    acc = Account(
        full_name="Test Account",
        email=email,
        company_name="Acme",
        segment="smb",
        health_status="healthy",
        created_at=datetime.utcnow(),
    )
    db_session.add(acc)
    db_session.commit()
    db_session.refresh(acc)
    return acc


def _make_ticket(db_session, account_id, **kwargs):
    from app.models import Ticket

    defaults = dict(
        title="Test ticket",
        description="Some description",
        status="open",
        priority="medium",
        created_at=datetime.utcnow(),
    )
    defaults.update(kwargs)
    t = Ticket(account_id=account_id, **defaults)
    db_session.add(t)
    db_session.commit()
    db_session.refresh(t)
    return t


def test_list_tickets_empty(client):
    r = client.get("/api/tickets")
    assert r.status_code == 200
    assert r.json() == []


def test_list_tickets_returns_all(client, db_session):
    acc = _make_account(db_session)
    _make_ticket(db_session, acc.id)
    _make_ticket(db_session, acc.id, title="Second")
    r = client.get("/api/tickets")
    assert r.status_code == 200
    assert len(r.json()) == 2


def test_list_tickets_filter_status(client, db_session):
    acc = _make_account(db_session)
    _make_ticket(db_session, acc.id, status="open")
    _make_ticket(db_session, acc.id, status="resolved")
    r = client.get("/api/tickets?status=open")
    assert r.status_code == 200
    data = r.json()
    assert len(data) == 1
    assert data[0]["status"] == "open"


def test_list_tickets_filter_priority(client, db_session):
    acc = _make_account(db_session)
    _make_ticket(db_session, acc.id, priority="high")
    _make_ticket(db_session, acc.id, priority="low")
    r = client.get("/api/tickets?priority=high")
    data = r.json()
    assert len(data) == 1
    assert data[0]["priority"] == "high"


def test_list_tickets_filter_account(client, db_session):
    acc1 = _make_account(db_session, email="a1@x.com")
    acc2 = _make_account(db_session, email="a2@x.com")
    _make_ticket(db_session, acc1.id)
    _make_ticket(db_session, acc2.id)
    r = client.get(f"/api/tickets?account_id={acc1.id}")
    data = r.json()
    assert len(data) == 1
    assert data[0]["account_id"] == acc1.id


def test_ticket_response_shape(client, db_session):
    acc = _make_account(db_session)
    t = _make_ticket(db_session, acc.id)
    r = client.get("/api/tickets")
    data = r.json()
    assert len(data) == 1
    for field in ["id", "account_id", "title", "description", "status", "priority", "created_at"]:
        assert field in data[0], f"Missing field: {field}"
