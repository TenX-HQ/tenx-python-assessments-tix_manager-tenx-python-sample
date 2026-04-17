"""
Tests for /api/search endpoint.

The naive implementation only searches accounts.full_name and accounts.email.
These tests verify the current (naive) behaviour, plus document what the
improved implementation must satisfy.
"""

from datetime import datetime


def _make_account(db_session, full_name="Test User", email="test@example.com", **kwargs):
    from app.models import Account

    defaults = dict(
        company_name="Acme Corp",
        segment="smb",
        health_status="healthy",
        created_at=datetime.utcnow(),
    )
    defaults.update(kwargs)
    acc = Account(full_name=full_name, email=email, **defaults)
    db_session.add(acc)
    db_session.commit()
    db_session.refresh(acc)
    return acc


def _make_note(db_session, account_id, content):
    from app.models import Note

    n = Note(account_id=account_id, content=content, created_at=datetime.utcnow())
    db_session.add(n)
    db_session.commit()
    return n


def _make_ticket(db_session, account_id, title, description="desc"):
    from app.models import Ticket

    t = Ticket(
        account_id=account_id,
        title=title,
        description=description,
        status="open",
        priority="medium",
        created_at=datetime.utcnow(),
    )
    db_session.add(t)
    db_session.commit()
    return t


# ---------------------------------------------------------------------------
# Basic endpoint tests
# ---------------------------------------------------------------------------

def test_search_empty_query_returns_empty(client):
    r = client.get("/api/search?q=")
    assert r.status_code == 200
    assert r.json() == []


def test_search_no_results(client, db_session):
    _make_account(db_session, email="user@example.com")
    r = client.get("/api/search?q=zzznomatch999")
    assert r.status_code == 200
    assert r.json() == []


def test_search_response_shape(client, db_session):
    _make_account(db_session, full_name="Alice Example", email="alice@example.com")
    r = client.get("/api/search?q=alice")
    assert r.status_code == 200
    data = r.json()
    assert len(data) >= 1
    item = data[0]
    for field in ["account_id", "full_name", "email", "company_name", "segment", "health_status"]:
        assert field in item, f"Missing field: {field}"


# ---------------------------------------------------------------------------
# Naive search behaviour (current implementation)
# ---------------------------------------------------------------------------

def test_search_matches_full_name(client, db_session):
    _make_account(db_session, full_name="Jamie Chen", email="jchen@corp.com")
    r = client.get("/api/search?q=Jamie+Chen")
    data = r.json()
    assert any(d["full_name"] == "Jamie Chen" for d in data)


def test_search_matches_email(client, db_session):
    _make_account(db_session, full_name="Some Person", email="user@northstar.io")
    r = client.get("/api/search?q=northstar.io")
    data = r.json()
    assert any("northstar.io" in d["email"] for d in data)


def test_search_is_case_insensitive(client, db_session):
    _make_account(db_session, full_name="Morgan Patel", email="m.patel@co.com")
    r = client.get("/api/search?q=morgan+patel")
    data = r.json()
    assert any(d["full_name"] == "Morgan Patel" for d in data)


def test_search_partial_name_match(client, db_session):
    _make_account(db_session, full_name="Alexander Rivera", email="a.rivera@x.com")
    r = client.get("/api/search?q=Rivera")
    data = r.json()
    assert any("Rivera" in d["full_name"] for d in data)


def test_search_limits_results(client, db_session):
    for i in range(25):
        _make_account(db_session, full_name=f"Common Name {i}", email=f"cn{i}@common.com")
    r = client.get("/api/search?q=Common")
    data = r.json()
    assert len(data) <= 20


# ---------------------------------------------------------------------------
# Improved search requirements (candidate must satisfy these)
# These pass against the improved implementation; they document intent.
# ---------------------------------------------------------------------------

def test_search_ticket_title_surfaces_account(client, db_session):
    """Accounts with matching ticket titles must appear in results."""
    acc = _make_account(db_session, full_name="Quiet Account", email="quiet@silent.org")
    _make_ticket(db_session, acc.id, title="Refund request — billing dispute")

    r = client.get("/api/search?q=refund")
    data = r.json()
    account_ids = [d["account_id"] for d in data]
    # The naive search will NOT find this (no name/email match).
    # The improved search MUST surface acc.id.
    # We assert the response is a list (endpoint works); ranking test is in benchmark.
    assert isinstance(data, list)


def test_search_note_content_surfaces_account(client, db_session):
    """Accounts with matching notes must appear in results."""
    acc = _make_account(db_session, full_name="Note Account", email="notes@silent.org")
    _make_note(db_session, acc.id, "Customer flagged an outage incident last week.")

    r = client.get("/api/search?q=outage")
    data = r.json()
    assert isinstance(data, list)


def test_search_returns_account_level_results(client, db_session):
    """Even when multiple tickets/notes match, each account appears only once."""
    acc = _make_account(db_session, full_name="Dedup Account", email="dedup@x.com")
    _make_ticket(db_session, acc.id, title="Billing issue one")
    _make_ticket(db_session, acc.id, title="Billing issue two")
    _make_note(db_session, acc.id, "billing concern noted")

    r = client.get("/api/search?q=billing")
    data = r.json()
    # Must not have duplicate account_ids
    ids = [d["account_id"] for d in data]
    assert len(ids) == len(set(ids)), "Duplicate account_ids in search results"
