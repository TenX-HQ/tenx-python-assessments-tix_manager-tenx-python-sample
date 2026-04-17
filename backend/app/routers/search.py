from fastapi import APIRouter, Depends, Query
from sqlalchemy import or_, text
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Account
from app.schemas import SearchResult

router = APIRouter(prefix="/api/search", tags=["search"])


# ---------------------------------------------------------------------------
# NAIVE IMPLEMENTATION (current — intentionally weak)
# Searches only accounts.full_name and accounts.email using ILIKE.
# Does not search notes or tickets. No ranking.
# ---------------------------------------------------------------------------

def _naive_search(db: Session, q: str) -> list[SearchResult]:
    pattern = f"%{q}%"
    rows = (
        db.query(Account)
        .filter(
            or_(
                Account.full_name.ilike(pattern),
                Account.email.ilike(pattern),
            )
        )
        .limit(20)
        .all()
    )
    return [
        SearchResult(
            account_id=a.id,
            full_name=a.full_name,
            email=a.email,
            company_name=a.company_name,
            segment=a.segment,
            health_status=a.health_status,
            snippet=None,
        )
        for a in rows
    ]


# ---------------------------------------------------------------------------
# IMPROVED IMPLEMENTATION (candidate task — DO NOT MODIFY above this line)
# Uncomment the block below and wire it into the endpoint to replace the
# naive search. Goals:
#   - Search across accounts (name, email, company), notes (content),
#     and tickets (title, description)
#   - Return account-level results (deduplicated)
#   - Rank results by relevance (matches in name > ticket title > notes)
#   - p95 latency < 200ms on seeded dataset (~48k rows)
# ---------------------------------------------------------------------------

# def _improved_search(db: Session, q: str) -> list[SearchResult]:
#     sql = text(
#         """
#         WITH account_hits AS (
#             SELECT
#                 a.id,
#                 ts_rank(
#                     to_tsvector('english', coalesce(a.full_name,'') || ' ' || coalesce(a.email,'') || ' ' || coalesce(a.company_name,'')),
#                     plainto_tsquery('english', :q)
#                 ) * 3 AS score,
#                 a.full_name || ' <' || a.email || '>' AS snippet
#             FROM accounts a
#             WHERE to_tsvector('english', coalesce(a.full_name,'') || ' ' || coalesce(a.email,'') || ' ' || coalesce(a.company_name,''))
#                   @@ plainto_tsquery('english', :q)
#         ),
#         ticket_hits AS (
#             SELECT
#                 t.account_id AS id,
#                 MAX(ts_rank(
#                     to_tsvector('english', coalesce(t.title,'') || ' ' || coalesce(t.description,'')),
#                     plainto_tsquery('english', :q)
#                 )) * 2 AS score,
#                 MAX(t.title) AS snippet
#             FROM tickets t
#             WHERE to_tsvector('english', coalesce(t.title,'') || ' ' || coalesce(t.description,''))
#                   @@ plainto_tsquery('english', :q)
#             GROUP BY t.account_id
#         ),
#         note_hits AS (
#             SELECT
#                 n.account_id AS id,
#                 MAX(ts_rank(
#                     to_tsvector('english', coalesce(n.content,'')),
#                     plainto_tsquery('english', :q)
#                 )) AS score,
#                 LEFT(MAX(n.content), 120) AS snippet
#             FROM notes n
#             WHERE to_tsvector('english', coalesce(n.content,''))
#                   @@ plainto_tsquery('english', :q)
#             GROUP BY n.account_id
#         ),
#         combined AS (
#             SELECT id, SUM(score) AS total_score, MAX(snippet) AS snippet
#             FROM (
#                 SELECT id, score, snippet FROM account_hits
#                 UNION ALL
#                 SELECT id, score, snippet FROM ticket_hits
#                 UNION ALL
#                 SELECT id, score, snippet FROM note_hits
#             ) sub
#             GROUP BY id
#             ORDER BY total_score DESC
#             LIMIT 20
#         )
#         SELECT
#             a.id, a.full_name, a.email, a.company_name, a.segment, a.health_status,
#             c.snippet
#         FROM combined c
#         JOIN accounts a ON a.id = c.id
#         ORDER BY c.total_score DESC
#         """
#     )
#     rows = db.execute(sql, {"q": q}).mappings().all()
#     return [
#         SearchResult(
#             account_id=r["id"],
#             full_name=r["full_name"],
#             email=r["email"],
#             company_name=r["company_name"],
#             segment=r["segment"],
#             health_status=r["health_status"],
#             snippet=r["snippet"],
#         )
#         for r in rows
#     ]


@router.get("", response_model=list[SearchResult])
def search(q: str = Query("", min_length=0), db: Session = Depends(get_db)):
    if not q.strip():
        return []
    return _naive_search(db, q.strip())
    # CANDIDATE: replace the line above with:
    # return _improved_search(db, q.strip())
