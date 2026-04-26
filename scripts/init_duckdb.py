"""
scripts/init_duckdb.py
Orchestrates TPC-H data generation for the semantic layer POC.
Layer: data generation / infrastructure.

Steps:
  1. Ensures the data/ directory exists at the repo root
  2. Opens an in-memory DuckDB connection
  3. Executes scripts/init_duckdb.sql (installs tpch, generates sf=1 data,
     exports orders/customer/lineitem/nation to Parquet)
  4. Prints progress and exits with code 1 on any error

Run via: uv run python scripts/init_duckdb.py  (called by `make data`)
"""

import sys
from pathlib import Path

import duckdb

# Resolve paths relative to this file so the script works from any CWD.
REPO_ROOT = Path(__file__).parent.parent
DATA_DIR = REPO_ROOT / "data"
SQL_FILE = REPO_ROOT / "scripts" / "init_duckdb.sql"


def main() -> None:
    print("Creating data/ directory...")
    DATA_DIR.mkdir(exist_ok=True)

    print("Reading SQL file...")
    sql = SQL_FILE.read_text(encoding="utf-8")

    print("Generating TPC-H sf=1 data (this may take ~30 seconds)...")
    try:
        # In-memory connection: the SQL copies data OUT to parquet files,
        # so no persistent DuckDB file is needed at this stage.
        con = duckdb.connect()
        # DuckDB resolves COPY TO paths relative to the process CWD.
        # We explicitly change to REPO_ROOT so 'data/orders.parquet' resolves correctly.
        import os
        os.chdir(REPO_ROOT)
        con.execute(sql)
        con.close()
    except duckdb.Error as exc:
        print(f"ERROR: DuckDB failed — {exc}", file=sys.stderr)
        sys.exit(1)

    parquet_files = list(DATA_DIR.glob("*.parquet"))
    print(f"Done. {len(parquet_files)} parquet file(s) written to data/:")
    for f in sorted(parquet_files):
        size_mb = f.stat().st_size / (1024 * 1024)
        print(f"  {f.name}  ({size_mb:.1f} MB)")


if __name__ == "__main__":
    main()
