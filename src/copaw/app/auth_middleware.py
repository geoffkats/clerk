# -*- coding: utf-8 -*-
"""Optional bearer-token authentication middleware.

Activated by setting the ``CLERK_API_TOKEN`` environment variable.
When set, every request to ``/api/*`` must include::

    Authorization: Bearer <token>

The following paths are always allowed without a token (public routes):
- ``/api/mcp-auth/*``  (Google OAuth PKCE callbacks)
- ``/api/version``     (public health/version probe)
- ``/``                (index.html SPA)
- Static assets        (anything without ``/api/`` prefix)

When ``CLERK_API_TOKEN`` is not set, the middleware is a no-op and adds no
overhead.
"""
from __future__ import annotations

import hmac
import os
from typing import Callable

from fastapi import Request, Response
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.responses import JSONResponse


_ENV_VAR = "CLERK_API_TOKEN"

# Paths under /api/ that must remain unauthenticated
_PUBLIC_API_PREFIXES = (
    "/api/mcp-auth/",
    "/api/version",
)


def _get_token() -> str:
    """Return configured token or empty string (= auth disabled)."""
    return os.environ.get(_ENV_VAR, "").strip()


def _constant_time_compare(a: str, b: str) -> bool:
    return hmac.compare_digest(a.encode(), b.encode())


class BearerTokenMiddleware(BaseHTTPMiddleware):
    """Starlette middleware that enforces Bearer token on /api/* routes."""

    async def dispatch(self, request: Request, call_next: Callable) -> Response:
        token = _get_token()

        # If no token configured → transparent pass-through
        if not token:
            return await call_next(request)

        path = request.url.path

        # Always allow non-API routes (SPA, static files)
        if not path.startswith("/api"):
            return await call_next(request)

        # Always allow public API routes
        for public in _PUBLIC_API_PREFIXES:
            if path.startswith(public) or path == public.rstrip("/"):
                return await call_next(request)

        # Validate Authorization header
        auth_header = request.headers.get("Authorization", "")
        if not auth_header.lower().startswith("bearer "):
            return JSONResponse(
                status_code=401,
                content={"detail": "Authorization header missing or malformed. Use: Bearer <token>"},
                headers={"WWW-Authenticate": "Bearer"},
            )

        submitted = auth_header[7:].strip()  # strip "Bearer "
        if not _constant_time_compare(submitted, token):
            return JSONResponse(
                status_code=401,
                content={"detail": "Invalid API token"},
                headers={"WWW-Authenticate": "Bearer"},
            )

        return await call_next(request)
