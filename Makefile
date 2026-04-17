.PHONY: dev backend frontend seed reset-db test benchmark verify help

# Default target
help:
	@echo "Ticket Manager — available commands:"
	@echo ""
	@echo "  make dev        Start full stack (backend + frontend)"
	@echo "  make backend    Start FastAPI backend only"
	@echo "  make frontend   Start React frontend only"
	@echo "  make seed       Seed the database with ~48k rows"
	@echo "  make reset-db   Drop, recreate and re-seed the database"
	@echo "  make test       Run pytest test suite"
	@echo "  make benchmark  Run search latency benchmark"
	@echo "  make verify     Run tests + benchmark (grading entrypoint)"
	@echo ""

# Start both backend and frontend (requires tmux or runs sequentially)
dev:
	@echo "Starting backend and frontend..."
	@trap 'kill %1 %2 2>/dev/null; exit' INT; \
	  cd backend && uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload & \
	  cd frontend && npm run dev & \
	  wait

backend:
	cd backend && uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload

frontend:
	cd frontend && npm run dev

seed:
	@echo "Running seed script..."
	python seed/seed.py

reset-db:
	@echo "Resetting database..."
	python -c "\
import os, sys; \
sys.path.insert(0, 'backend'); \
from sqlalchemy import create_engine, text; \
url = os.environ.get('DATABASE_URL', 'postgresql://postgres:postgres@localhost:5432/ticketmanager'); \
engine = create_engine(url); \
with engine.connect() as conn: \
    conn.execute(text('DROP TABLE IF EXISTS tickets, notes, accounts CASCADE')); \
    conn.commit(); \
print('Tables dropped.')"
	$(MAKE) seed

test:
	pytest tests/ -v

benchmark:
	@echo "Running search benchmark..."
	python benchmarks/benchmark_search.py

verify: test benchmark
	@echo ""
	@echo "All checks complete."
