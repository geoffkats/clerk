# -*- coding: utf-8 -*-
"""Usage summary API for dashboard token/API monitoring."""

from __future__ import annotations

from fastapi import APIRouter, HTTPException, Query, Request


router = APIRouter(prefix="/usage", tags=["usage"])


@router.get("/summary")
async def get_usage_summary(
    request: Request,
    days: int = Query(7, ge=1, le=90, description="Rolling window in days"),
):
    runner = getattr(request.app.state, "runner", None)
    if runner is None or getattr(runner, "usage_tracker", None) is None:
        raise HTTPException(
            status_code=503,
            detail="Usage tracker not initialized",
        )
    return await runner.usage_tracker.get_summary(days=days)
