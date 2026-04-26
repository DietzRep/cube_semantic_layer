# Semantic Layer POC

> **This is a proof-of-concept** built to evaluate [Cube](https://cube.dev) as a semantic layer.
> The goal: define metrics once and serve them to multiple consumers — portals, AI chat, BI tools,
> and LLM clients — without duplicating business logic anywhere.
>
> **The React frontend exists solely to demonstrate Cube connectivity and row-level security
> across different personas (supplier, customer).** It is not a production application —
> there is no real backend, no user management, no persistent storage, and no authentication
> beyond the demo JWT token service. Treat it as a clickable proof of concept, not a
> deployable product.

---

## The Core Idea

```
                          ┌─────────────────────────────────────────────┐
                          │              Cube Semantic Layer             │
                          │                                              │
  Raw Data                │   One definition of truth:                  │
  ─────────               │   - total_revenue                           │
  TPC-H                   │   - order_count                             │
  (DuckDB)                │   - fulfillment_rate                        │
     │                    │   - avg_delay_days                          │
     │                    │   - ...                                      │
     ▼                    │                                              │
  dbt Core                │   Row-level security via JWT access policy:  │
  ─────────               │   - admin  → all rows                       │
  01_raw                  │   - supplier → WHERE supplier_id = {me}     │
  02_base     ──────────► │   - customer → WHERE customer_id = {me}     │
  03_core                 │                                              │
  04_marts                └──────────┬──────────────────────────────────┘
                                     │
                    ┌────────────────┼───────────────────────────┐
                    │                │                            │
                    ▼                ▼                            ▼
             ┌────────────┐  ┌─────────────┐           ┌────────────────┐
             │  Supplier  │  │  Customer   │           │   BI Tool      │
             │  Portal    │  │  Portal     │           │  (Metabase)    │
             │            │  │             │           │                │
             │ JWT:       │  │ JWT:        │           │ Cube SQL API   │
             │ role=sup   │  │ role=cust   │           │ (Postgres wire │
             │ supplier_  │  │ customer_   │           │  protocol)     │
             │ id=42      │  │ id=7        │           └────────────────┘
             └────────────┘  └─────────────┘
                    │                │
                    └────────┬───────┘
                             │
                    ┌────────┴───────┐
                    │                │
                    ▼                ▼
             ┌────────────┐  ┌─────────────┐
             │  AI Chat   │  │  Claude     │
             │  (OpenAI   │  │  Desktop    │
             │   + SSE)   │  │  via MCP    │
             │            │  │             │
             │ Queries    │  │ Natural     │
             │ Cube REST  │  │ language →  │
             │ with RLS   │  │ Cube REST   │
             └────────────┘  └─────────────┘
```

All five consumers read from the **same Cube YAML schemas**. `total_revenue` is calculated
once — not once per portal, not once per team. Adding a new consumer is a frontend concern
only; no business logic needs to be re-implemented.

---

## Stack

| Layer | Technology | Role |
|-------|-----------|------|
| Source | DuckDB TPC-H extension | Synthetic benchmark data (sf=1, ~6M rows) |
| Transform | dbt Core + dbt-duckdb | 4-layer pipeline: raw → base → core → marts |
| Semantic | Cube (Docker) | Single metric definitions, RLS, REST + SQL APIs |
| Auth | FastAPI token service | Signs JWTs with role + org ID claims |
| Supplier Portal | React + Vite + ECharts | Supplier-scoped dashboard + AI chat |
| Customer Portal | React + Vite + ECharts | Customer-scoped dashboard + AI chat |
| AI Chat | FastAPI + OpenAI | Streaming SSE, tool-calling, inline chart rendering |
| BI Tool | Metabase | Ad-hoc exploration via Cube SQL API |
| LLM Client | MCP + Claude Desktop | Natural language queries, no extra schema config |

---

## Prerequisites

- **[uv](https://docs.astral.sh/uv/)** — Python package manager
- **Node.js 18+** and npm
- **[Docker Desktop](https://www.docker.com/products/docker-desktop/)**
- **Python 3.13** (managed automatically via `.python-version`)

---

## Setup

### 1. Clone and configure

```bash
git clone https://github.com/DietzRep/cube_semantic_layer.git
cd cube_semantic_layer
cp .env.example .env
# Edit .env — add OPENAI_API_KEY if you want the AI chat panel
```

### 2. Install Python dependencies

```bash
make init
```

### 3. Generate TPC-H data

```bash
make data
# Creates data/ with parquet files + data/tpch.duckdb
```

### 4. Run dbt

```bash
make dbt
# Builds all models: raw → base → core → marts
# Enforces column-level contracts on core + mart layers
```

### 5. Start Cube + services

```bash
make cube        # dev mode  (no RLS — good for exploring the Cube Playground)
make cube-rls    # RLS mode  (JWT required — use this to test the portals end-to-end)
```

Services started:
- Cube REST API + Playground: `http://localhost:4000`
- Cube SQL API (Metabase): `localhost:15432`
- Token service: `http://localhost:8000`
- AI chat service: `http://localhost:8001`
- Metabase: `http://localhost:3001`

### 6. Start the frontend

```bash
make frontend
# React app at http://localhost:5173
```

### 7. Connect Claude Desktop (MCP)

Edit `%APPDATA%\Claude\claude_desktop_config.json` (Windows) or
`~/Library/Application Support/Claude/claude_desktop_config.json` (macOS):

```json
{
  "mcpServers": {
    "cube-semantic-layer": {
      "command": "uvx",
      "args": [
        "--with",
        "cubejs-mcp-server @ git+https://github.com/isaacwasserman/mcp_cube_server.git",
        "python",
        "-m",
        "cubejs_mcp.server"
      ],
      "env": {
        "CUBE_REST_API_URL": "http://localhost:4000/cubejs-api/v1",
        "CUBE_API_TOKEN": "local-dev-secret",
        "CUBE_TOKEN_PAYLOAD": "{\"role\":\"admin\"}"
      }
    }
  }
}
```

Restart Claude Desktop. Example questions:
- "What cubes and metrics are available?"
- "What was total revenue last year?"
- "Top 5 suppliers by fulfillment rate?"
- "Compare revenue by market segment."

---

## Row-Level Security

Cube's `access_policy` in `Orders.yml` maps JWT claims to row filters:

```yaml
access_policy:
  - role: admin     # no filter — full access
  - role: supplier
    row_level:
      filters:
        - member: supplier_id
          operator: equals
          values: ["{securityContext.supplier_id}"]
  - role: customer
    row_level:
      filters:
        - member: customer_id
          operator: equals
          values: ["{securityContext.customer_id}"]
```

The token service (`scripts/token_service.py`) signs JWTs with the appropriate claim.
`cube.js` maps the `role` claim to the matching access policy group via `contextToRoles`.

---

## Project Structure

```
/
├── Makefile                    ← init / data / dbt / cube / cube-rls / frontend
├── docker-compose.yml          ← Cube, token-service, chat-service, Metabase
├── Dockerfile.token            ← uv-based image for token service
├── Dockerfile.chat             ← uv-based image for chat service
├── pyproject.toml              ← Python deps with token-svc / chat-svc groups
├── dbt/
│   └── models/
│       ├── 01_raw/             ← views over parquet files
│       ├── 02_base/            ← column renaming + type casting
│       ├── 03_core/            ← joins + computed columns (contracts enforced)
│       └── 04_marts/           ← star schema: fct_orders + dim_*  (contracts enforced)
├── cube/
│   ├── cube.js                 ← contextToRoles: JWT role → access_policy group
│   └── schema/
│       ├── Orders.yml          ← fact cube: measures + RLS access_policy
│       ├── Customers.yml       ← customer dimension
│       ├── Suppliers.yml       ← supplier dimension
│       ├── Products.yml        ← product dimension
│       └── Dates.yml           ← date dimension
├── scripts/
│   ├── init_duckdb.py          ← TPC-H data generation
│   ├── token_service.py        ← FastAPI: POST /api/token/{supplier,customer,admin}
│   └── chat_service.py         ← FastAPI: POST /chat — OpenAI streaming + Cube tool call
└── frontend/
    └── src/
        ├── App.jsx             ← state machine: home → supplier / customer portal
        ├── auth.js             ← generateToken / generateCustomerToken
        └── components/
            ├── HomePage.jsx         ← landing page, portal selector
            ├── LoginPage.jsx        ← supplier login
            ├── CustomerLoginPage.jsx
            ├── CustomerDashboard.jsx
            ├── SupplierKpis.jsx
            ├── RevenueChart.jsx
            ├── TopProducts.jsx
            ├── TopCustomers.jsx
            └── ChatPanel.jsx        ← SSE streaming, inline ECharts, expand lightbox
```
