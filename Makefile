
.PHONY: init data dbt cube cube-rls frontend help

help:
	@echo "Usage:"
	@echo "  make init      Install Python dependencies via uv"
	@echo "  make data      Generate TPC-H parquet files and DuckDB database"
	@echo "  make dbt       Build all dbt models and run tests"
	@echo "  make cube      Start Cube + token service + Metabase (dev mode, no RLS)"
	@echo "  make cube-rls  Start Cube + token service + Metabase (RLS enforced)"
	@echo "  make frontend  Install Node deps and start the Vite dev server"

init:
	uv sync

data:
	uv run python scripts/init_duckdb.py

dbt:
	cd dbt && uv run dbt build

# Dev mode: token validation disabled, access_policy not enforced.
# Good for building and exploring the Dev Playground.
cube:
	docker compose up --build

# RLS mode: token validation enabled, access_policy enforced.
# Required to test supplier org filtering end-to-end.
# Get an admin JWT for MCP/Metabase: curl -X POST http://localhost:8000/api/token/admin
cube-rls:
	docker compose -f docker-compose.yml -f docker-compose.rls.yml up --build

frontend:
	cd frontend && npm install && npm run dev
