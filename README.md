# TenX Assessment

## TenX AI Assistant (Required)

This assessment requires the TenX AI assistant. It is pre-installed in the Codespace.

**Launch the assistant:**

```bash
tenx-ai
```

Use only this assistant for AI help during the assessment.

## Assessment Rules

- You are required to use the TenX AI Assistant for this exercise.
- External AI tools are not allowed (including chatbots, code assistants, or AI browser tools outside this environment).
- Solutions submitted with external AI assistance may be disqualified.

## How You Will Be Evaluated

- Solution performance and quality (correctness, passing tests, and efficiency for the stated task).
- Time spent completing the exercise.
- How effectively you use the TenX AI Assistant as a tool while solving the problem.

## Submission

When your solution is complete, submit from the repository root with:

```bash
tenx-submit
```

---

# Ticket Manager

A full-stack SaaS dashboard for managing customer accounts, tickets, and internal notes. Used by operations teams to track account health and support activity.

## Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18 + TypeScript + Vite |
| Backend | FastAPI + SQLAlchemy |
| Database | PostgreSQL 16 |
| Testing | pytest |
| Containers | Docker + docker-compose |

## Quick Start (Codespaces)

Open in GitHub Codespaces. The devcontainer will:
1. Start PostgreSQL
2. Install Python and Node dependencies
3. Seed the database (~48k rows)
4. Forward ports 8000 (API) and 5173 (UI)

Then start the servers:
```bash
make backend   # terminal 1
make frontend  # terminal 2
```

## Quick Start (local)

```bash
# 1. Start Postgres
docker run -d --name pg \
  -e POSTGRES_PASSWORD=postgres \
  -e POSTGRES_DB=ticketmanager \
  -p 5432:5432 postgres:16-alpine

# 2. Install dependencies
pip install -e '.[dev,seed]'
cd frontend && npm install && cd ..

# 3. Seed data
make seed

# 4. Run servers
make dev
```

Visit http://localhost:5173

## Make Commands

```
make dev        Start full stack (backend + frontend)
make backend    Start FastAPI backend only  (port 8000)
make frontend   Start React frontend only   (port 5173)
make seed       Load ~8k accounts, ~20k notes, ~20k tickets
make reset-db   Drop + recreate tables + re-seed
make test       Run pytest suite
make benchmark  Run search latency benchmark (p95 threshold: 200ms)
make verify     Run all tests + benchmark  ← grading entrypoint
```

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/accounts` | List accounts (filterable by segment, health_status) |
| GET | `/api/accounts/{id}` | Account detail with notes and tickets |
| GET | `/api/tickets` | List tickets (filterable by status, priority, account_id) |
| GET | `/api/search?q=...` | Global search |
| GET | `/health` | Health check |

## Assessment Task

**Upgrade the global search.**

The current implementation (`backend/app/routers/search.py`) is intentionally weak:
- Only searches `accounts.full_name` and `accounts.email`
- Uses naive `ILIKE '%query%'` with no ranking
- Does not search tickets or notes

Your goal is to replace `_naive_search` with an implementation that:

1. Searches across **accounts**, **notes**, and **tickets**
2. Returns **account-level** results (deduplicated — one row per account)
3. **Ranks** results by relevance (name match > ticket title match > note match)
4. Meets a **p95 latency target of 200ms** on the seeded dataset

The improved implementation is already written and commented out in `search.py`. You can use it as a starting point, modify it, or write your own.

To wire in the improved search, find this line at the bottom of `search.py`:
```python
return _naive_search(db, q.strip())
# CANDIDATE: replace the line above with:
# return _improved_search(db, q.strip())
```

### Ranking expectations

| Query | Expected top result |
|-------|-------------------|
| `northstar.io` | Account with `@northstar.io` email |
| `jamie chen` | Account whose name is “Jamie Chen” |
| `refund` | Account with “Refund” in ticket title (not just notes) |
| `enterprise renewal` | Accounts with repeated mentions across tickets + notes |
| `outage` | Accounts with incident-related tickets/notes |

### Running the grading suite

```bash
make verify
```

This runs `pytest` then `benchmark_search.py`. The benchmark fails if p95 > 200ms.

## Project Structure

```
.
├── .devcontainer/          Codespaces config + docker-compose
├── backend/
│   └── app/
│       ├── main.py         FastAPI app + lifespan
│       ├── database.py     SQLAlchemy engine + session
│       ├── models.py       Account, Note, Ticket ORM models
│       ├── schemas.py      Pydantic response schemas
│       └── routers/
│           ├── accounts.py
│           ├── tickets.py
│           └── search.py   ← candidate task lives here
├── frontend/
│   └── src/
│       ├── api.ts          Typed API client
│       ├── App.tsx
│       ├── components/     Layout, SearchBar
│       └── pages/          Dashboard, Accounts, AccountDetail, Tickets, SearchResults
├── seed/
│   └── seed.py             Faker-based seed script
├── benchmarks/
│   ├── benchmark_search.py
│   └── benchmark_queries.json
├── tests/
│   ├── conftest.py
│   ├── test_accounts.py
│   ├── test_tickets.py
│   └── test_search.py
├── Makefile
└── pyproject.toml
```
