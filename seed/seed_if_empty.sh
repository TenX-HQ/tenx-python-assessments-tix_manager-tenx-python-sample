#!/usr/bin/env bash
# Seeds the database only if the accounts table is empty or doesn't exist.
set -e

COUNT=$(python -c "
import os, sys
sys.path.insert(0, 'backend')
from sqlalchemy import create_engine, text
try:
    e = create_engine(os.environ['DATABASE_URL'])
    with e.connect() as c:
        print(c.execute(text('SELECT COUNT(*) FROM accounts')).scalar())
except Exception:
    print(0)
" 2>/dev/null)

if [ "$COUNT" -gt 0 ] 2>/dev/null; then
    echo "DB already seeded ($COUNT accounts). Skipping."
else
    echo "Seeding database..."
    python seed/seed.py
fi
