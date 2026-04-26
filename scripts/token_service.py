# scripts/token_service.py
# Minimal JWT token service for the supplier portal.
# Signs Cube API tokens with CUBE_API_SECRET — the secret never reaches the browser.
#
# Endpoints:
#   POST /api/token         { supplier_ids: [...] } → supplier-scoped JWT (React portal)
#   POST /api/token/admin   → admin JWT (MCP, Metabase, internal use)
#
# Run via: make token-service
# Layer: infrastructure / auth.

import os
import time

import jwt
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

app = FastAPI(title="Cube Token Service")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_methods=["POST"],
    allow_headers=["Content-Type"],
)


def _secret() -> str:
    secret = os.environ.get("CUBE_API_SECRET")
    if not secret:
        raise HTTPException(status_code=500, detail="CUBE_API_SECRET is not set")
    return secret


class SupplierTokenRequest(BaseModel):
    supplier_id: int


@app.post("/api/token")
def get_supplier_token(req: SupplierTokenRequest):
    """Issues a supplier-scoped JWT for the React portal.
    The token contains a single supplier_id; Cube's access_policy
    uses it to apply a row-level equality filter automatically.
    """
    payload = {
        "role": "supplier",
        "supplier_id": req.supplier_id,  # scalar integer matches BIGINT column
        "exp": int(time.time()) + 3600,
    }
    token = jwt.encode(payload, _secret(), algorithm="HS256")
    return {"token": token}


class CustomerTokenRequest(BaseModel):
    customer_id: int


@app.post("/api/token/customer")
def get_customer_token(req: CustomerTokenRequest):
    """Issues a customer-scoped JWT. Cube filters all Orders to
    WHERE customer_id = {securityContext.customer_id} automatically."""
    payload = {
        "role": "customer",
        "customer_id": req.customer_id,
        "exp": int(time.time()) + 3600,
    }
    token = jwt.encode(payload, _secret(), algorithm="HS256")
    return {"token": token}


@app.post("/api/token/admin")
def get_admin_token():
    """Issues an admin JWT for MCP, Metabase, and internal tools.
    The admin role in access_policy has no row_level filter → full access.
    Short-lived (24 h) — used by the React portal on mount.
    """
    payload = {
        "role": "admin",
        "exp": int(time.time()) + 86400,
    }
    token = jwt.encode(payload, _secret(), algorithm="HS256")
    return {"token": token}


@app.post("/api/token/admin/static")
def get_static_admin_token():
    """Issues a long-lived admin JWT (1 year) for static configs like MCP or Metabase.
    Regenerate manually when rotating CUBE_API_SECRET.
    """
    payload = {
        "role": "admin",
        "exp": int(time.time()) + 365 * 24 * 3600,  # 1 year
    }
    token = jwt.encode(payload, _secret(), algorithm="HS256")
    return {"token": token}
