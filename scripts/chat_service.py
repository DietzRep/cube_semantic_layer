
import json
import os

import httpx
import jwt as pyjwt
import openai
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel

app = FastAPI(title="Chat Service")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_methods=["POST"],
    allow_headers=["Content-Type"],
)

CUBE_INTERNAL_URL = os.environ.get("CUBE_INTERNAL_URL", "http://localhost:4000")
CUBE_API_SECRET   = os.environ.get("CUBE_API_SECRET", "local-dev-secret")
OPENAI_API_KEY    = os.environ.get("OPENAI_API_KEY")

class ChatRequest(BaseModel):
    message: str
    cube_token: str
    history: list = []  # OpenAI message dicts from previous turns


QUERY_CUBE_TOOL = {
    "type": "function",
    "function": {
        "name": "query_cube",
        "description": (
            "Query the supplier's data from the semantic layer. "
            "Use measure and dimension names EXACTLY as listed in the system prompt. "
            "Always call this when the user asks about numbers, trends, rankings, or comparisons."
        ),
        "parameters": {
            "type": "object",
            "properties": {
                "measures": {
                    "type": "array",
                    "items": {"type": "string"},
                    "description": 'e.g. ["Orders.total_revenue", "Orders.order_count"]',
                },
                "dimensions": {
                    "type": "array",
                    "items": {"type": "string"},
                    "description": 'e.g. ["Products.product_name", "Customers.market_segment"]',
                },
                "timeDimensions": {
                    "type": "array",
                    "items": {
                        "type": "object",
                        "properties": {
                            "dimension":   {"type": "string"},
                            "granularity": {"type": "string", "enum": ["day", "week", "month", "quarter", "year"]},
                            "dateRange":   {"type": "string"},
                        },
                        "required": ["dimension", "granularity"],
                    },
                    "description": 'e.g. [{"dimension": "Orders.order_date", "granularity": "month", "dateRange": "last 12 months"}]',
                },
                "order": {
                    "type": "object",
                    "additionalProperties": {"type": "string", "enum": ["asc", "desc"]},
                    "description": 'e.g. {"Orders.total_revenue": "desc"}',
                },
                "limit": {
                    "type": "integer",
                    "description": "Max rows to return (default 10, max 50)",
                },
            },
            "required": ["measures"],
        },
    },
}


# ── Schema discovery — fetched fresh per request with the supplier JWT ─────────

async def _fetch_schema(cube_token: str) -> str:
    """
    Call Cube /meta with the supplier's JWT. The meta endpoint already respects
    access_policy — the supplier only sees cubes and members they're allowed to access.
    Returns a human-readable schema string for the system prompt.
    """
    try:
        async with httpx.AsyncClient() as client:
            resp = await client.get(
                f"{CUBE_INTERNAL_URL}/cubejs-api/v1/meta",
                headers={"Authorization": f"Bearer {cube_token}"},
                timeout=10,
            )
        resp.raise_for_status()
        cubes = resp.json().get("cubes", [])
    except Exception:
        return "Schema unavailable — Cube may be starting up."

    lines = []
    for cube in cubes:
        name     = cube["name"]
        measures = [m["name"] for m in cube.get("measures", [])]
        dims     = [d["name"] for d in cube.get("dimensions", [])]
        if not measures and not dims:
            continue
        lines.append(f"\nCube: {name}")
        if measures:
            lines.append(f"  Measures:   {', '.join(measures)}")
        if dims:
            lines.append(f"  Dimensions: {', '.join(dims)}")

    return "\n".join(lines) if lines else "No cubes available."


def _build_system_prompt(schema: str) -> str:
    return f"""You are a data assistant for a supplier on SupplierHub.
All data is already filtered to this supplier — you never see other suppliers' data.

Use query_cube() whenever the user asks about numbers, trends, products, or customers.
Use measure and dimension names EXACTLY as listed in the schema below — never invent names.

When you receive query results, give a brief conversational answer (1-3 sentences).
A chart will be rendered automatically from the data — do not describe or reproduce it in text.
For KPI-style single values (no chart), state the number naturally in your answer.

AVAILABLE SCHEMA (fetched live from Cube, scoped to this supplier):
{schema}

TIME SERIES QUERIES — use timeDimensions format:
  {{"dimension": "Orders.order_date", "granularity": "month", "dateRange": "last 12 months"}}
  Valid granularities: day, week, month, quarter, year
  Valid dateRange: "last N months", "last N years", "this year", or ["YYYY-MM-DD", "YYYY-MM-DD"]

EXAMPLES (follow these patterns exactly):

User: "What is my total revenue?"
Call: query_cube({{"measures": ["Orders.total_revenue"]}})

User: "Show my revenue per month over the last year"
Call: query_cube({{"measures": ["Orders.total_revenue"], "timeDimensions": [{{"dimension": "Orders.order_date", "granularity": "month", "dateRange": "last 12 months"}}]}})

User: "Top 5 products by revenue"
Call: query_cube({{"measures": ["Orders.total_revenue"], "dimensions": ["Products.product_name"], "order": {{"Orders.total_revenue": "desc"}}, "limit": 5}})

User: "How many orders per customer segment?"
Call: query_cube({{"measures": ["Orders.order_count"], "dimensions": ["Customers.market_segment"], "order": {{"Orders.order_count": "desc"}}}})

User: "What is my fulfillment rate?"
Call: query_cube({{"measures": ["Orders.fulfillment_rate"]}})
"""


# ── HTTP handler ───────────────────────────────────────────────────────────────

@app.post("/chat")
async def chat(req: ChatRequest):
    # Validate the supplier JWT before spending any API credits
    try:
        payload = pyjwt.decode(req.cube_token, CUBE_API_SECRET, algorithms=["HS256"])
        if payload.get("role") not in ("supplier", "admin", "customer"):
            raise HTTPException(status_code=403, detail="Invalid token role")
    except pyjwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired — please sign in again")
    except pyjwt.InvalidTokenError:
        raise HTTPException(status_code=403, detail="Invalid token")

    return StreamingResponse(
        _chat_stream(req),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "X-Accel-Buffering": "no",   # disable nginx buffering if behind a proxy
        },
    )


# ── Streaming AI loop ──────────────────────────────────────────────────────────

async def _chat_stream(req: ChatRequest):
    # 1. Fetch live schema using supplier JWT — always accurate, zero hardcoding
    schema        = await _fetch_schema(req.cube_token)
    system_prompt = _build_system_prompt(schema)

    # AsyncOpenAI is required inside an async generator — sync OpenAI blocks the event loop
    client = openai.AsyncOpenAI(api_key=OPENAI_API_KEY)

    # Build message history (system + prior turns + new user message)
    messages = (
        [{"role": "system", "content": system_prompt}]
        + req.history
        + [{"role": "user", "content": req.message}]
    )

    for _round in range(4):  # cap at 4 tool-call rounds to bound API spend
        stream = await client.chat.completions.create(
            model="gpt-4o-mini",  # swap to "gpt-4o" for more reliable tool use
            messages=messages,
            tools=[QUERY_CUBE_TOOL],
            stream=True,
        )

        # Accumulate streamed chunks
        tool_calls_acc: dict[int, dict] = {}  # index → {id, name, arguments}
        full_text     = ""
        finish_reason = None

        async for chunk in stream:
            choice        = chunk.choices[0]
            delta         = choice.delta
            finish_reason = choice.finish_reason or finish_reason

            # Stream text tokens to the browser immediately
            if delta.content:
                full_text += delta.content
                yield f"data: {json.dumps({'type': 'text_delta', 'content': delta.content})}\n\n"

            # Accumulate tool call arguments (arrive in streamed pieces)
            if delta.tool_calls:
                for tc in delta.tool_calls:
                    i = tc.index
                    if i not in tool_calls_acc:
                        tool_calls_acc[i] = {
                            "id":        tc.id or "",
                            "name":      tc.function.name or "",
                            "arguments": "",
                        }
                    if tc.id:
                        tool_calls_acc[i]["id"] = tc.id
                    if tc.function and tc.function.name:
                        tool_calls_acc[i]["name"] = tc.function.name
                    if tc.function and tc.function.arguments:
                        tool_calls_acc[i]["arguments"] += tc.function.arguments

        # If no tool calls, we're done
        if finish_reason != "tool_calls" or not tool_calls_acc:
            break

        # Append the assistant's tool-call turn (required by OpenAI API)
        messages.append({
            "role":    "assistant",
            "content": full_text or None,
            "tool_calls": [
                {
                    "id":       tc["id"],
                    "type":     "function",
                    "function": {"name": tc["name"], "arguments": tc["arguments"]},
                }
                for tc in tool_calls_acc.values()
            ],
        })

        # Execute each tool call, emit charts, append results
        for tc in tool_calls_acc.values():
            try:
                args = json.loads(tc["arguments"])
            except json.JSONDecodeError:
                args = {}

            rows, option = await _run_cube_query(args, req.cube_token)

            if option:
                yield f"data: {json.dumps({'type': 'chart', 'option': option})}\n\n"

            messages.append({
                "role":         "tool",
                "tool_call_id": tc["id"],
                "content":      json.dumps(rows[:50]),  # cap rows returned to model
            })

    yield 'data: {"type":"done"}\n\n'


# ── Cube query + chart auto-detection ─────────────────────────────────────────

_MONTH_ABBR = ["Jan","Feb","Mar","Apr","May","Jun",
                "Jul","Aug","Sep","Oct","Nov","Dec"]

def _fmt_date_label(value: str, granularity: str) -> str:
    """
    Convert a Cube ISO timestamp like '2023-01-01T00:00:00.000' into a
    human-readable axis label based on the query granularity.
    Falls back to the raw string if parsing fails.
    """
    try:
        # Accept both "2023-01-01" and "2023-01-01T00:00:00.000"
        date_part = str(value)[:10]            # "YYYY-MM-DD"
        y, m, d   = date_part.split("-")
        year, month, day = int(y), int(m), int(d)

        if granularity == "year":
            return str(year)
        if granularity == "quarter":
            q = (month - 1) // 3 + 1
            return f"Q{q} {year}"
        if granularity == "month":
            return f"{_MONTH_ABBR[month - 1]} {year}"
        if granularity == "week":
            return f"{year}-W{day:02d}"        # week number is in the day field from Cube
        # day / default
        return date_part
    except Exception:
        return str(value)


async def _run_cube_query(cube_query: dict, cube_token: str) -> tuple[list, dict | None]:
    """
    Execute a Cube REST query with the supplier's JWT (RLS applies automatically).
    Returns (rows, echarts_option_or_None).
    """
    try:
        async with httpx.AsyncClient() as client:
            resp = await client.get(
                f"{CUBE_INTERNAL_URL}/cubejs-api/v1/load",
                params={"query": json.dumps(cube_query)},
                headers={"Authorization": f"Bearer {cube_token}"},
                timeout=20,
            )
        resp.raise_for_status()
        rows = resp.json().get("data", [])
    except Exception as e:
        return [{"error": str(e)}], None

    measures  = cube_query.get("measures", [])
    dims      = cube_query.get("dimensions", [])
    time_dims = cube_query.get("timeDimensions", [])
    option    = None

    if not measures or len(rows) < 2:
        # Single value KPI or empty — Claude answers in text, no chart
        return rows, None

    if time_dims:
        # Cube returns time dimension keys with granularity appended:
        # e.g. "Orders.order_date" + granularity "month" → "Orders.order_date.month"
        granularity = time_dims[0].get("granularity", "day")
        dim_key     = f"{time_dims[0]['dimension']}.{granularity}"
        raw_labels  = [row.get(dim_key, "") for row in rows]
        labels      = [_fmt_date_label(v, granularity) for v in raw_labels]
        values      = [float(row.get(measures[0]) or 0) for row in rows]
        option  = {
            "xAxis":   {"type": "category", "data": labels,
                        "axisLabel": {"rotate": 35, "fontSize": 10}},
            "yAxis":   {"type": "value"},
            "series":  [{"type": "bar", "data": values,
                         "itemStyle": {"color": "#4f46e5"}}],
            "tooltip": {"trigger": "axis"},
            "grid":    {"left": 60, "right": 20, "top": 10, "bottom": 55},
        }

    elif dims:
        # Categorical → horizontal bar chart (naturally shows ranking)
        labels      = [str(row.get(dims[0], "?")) for row in rows]
        values      = [float(row.get(measures[0]) or 0) for row in rows]
        # Dynamic height: 28px per bar, min 220, capped at 420 in panel view
        chart_height = min(max(len(rows) * 28 + 40, 220), 420)
        # Left margin wide enough for long labels (roughly 7px per char, capped at 220)
        max_label_len = max((len(l) for l in labels), default=10)
        left_margin   = min(max(max_label_len * 7, 100), 220)
        option = {
            "xAxis":   {
                "type": "value",
                "axisLabel": {"fontSize": 10, "formatter": "{value}"},
            },
            "yAxis":   {
                "type": "category",
                "data": labels,
                "axisLabel": {"fontSize": 11, "overflow": "truncate", "width": left_margin - 10},
            },
            "series":  [{"type": "bar", "data": values,
                         "itemStyle": {"color": "#0891b2"}}],
            "tooltip": {"trigger": "axis"},
            "grid":    {"left": left_margin, "right": 24, "top": 10, "bottom": 30},
            "_height": chart_height,   # consumed by ChatPanel, not part of ECharts spec
        }

    return rows, option
