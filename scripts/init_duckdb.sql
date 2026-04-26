-- scripts/init_duckdb.sql
-- Installs and loads the DuckDB TPC-H extension, generates benchmark data
-- at scale factor 1 (~6 million line items), and exports each required table
-- to Parquet files in the data/ directory.
-- Layer: data generation / infrastructure.
-- Run via: uv run python scripts/init_duckdb.py (do not run directly)

INSTALL tpch;
LOAD tpch;
CALL dbgen(sf = 1);

COPY orders    TO 'data/orders.parquet'   (FORMAT PARQUET);
COPY customer  TO 'data/customer.parquet' (FORMAT PARQUET);
COPY lineitem  TO 'data/lineitem.parquet' (FORMAT PARQUET);
COPY nation    TO 'data/nation.parquet'   (FORMAT PARQUET);
COPY supplier  TO 'data/supplier.parquet' (FORMAT PARQUET);
COPY part      TO 'data/part.parquet'     (FORMAT PARQUET);
COPY partsupp  TO 'data/partsupp.parquet' (FORMAT PARQUET);
