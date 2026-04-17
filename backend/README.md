# Todo API

From the **repository root** (after `pip install -e ".[dev]"`):

```bash
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

SQLite file: `backend/todos.db` by default, or set `TODOS_DB_PATH` to override.

Tests: run **`pytest`** from the repo root (see [`PROBLEM.md`](../PROBLEM.md) and `tests/test_priority_feature.py`).
