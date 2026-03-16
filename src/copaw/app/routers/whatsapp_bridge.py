# -*- coding: utf-8 -*-
"""Smartwatch-style WhatsApp notification bridge endpoints."""

import asyncio
import json
import logging
from datetime import datetime
from typing import Any, Optional
from urllib.parse import urlencode
from urllib.request import Request, urlopen

from fastapi import APIRouter, Body, HTTPException, WebSocket, WebSocketDisconnect
from pydantic import BaseModel, Field

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/whatsapp", tags=["whatsapp"])


class ConnectionManager:
    """Tracks websocket clients and broadcasts events to all subscribers."""

    def __init__(self) -> None:
        self.active_connections: list[WebSocket] = []

    async def connect(self, websocket: WebSocket) -> None:
        await websocket.accept()
        self.active_connections.append(websocket)

    def disconnect(self, websocket: WebSocket) -> None:
        if websocket in self.active_connections:
            self.active_connections.remove(websocket)

    async def broadcast(self, message: dict[str, Any]) -> None:
        payload = json.dumps(message)
        stale: list[WebSocket] = []

        for connection in self.active_connections:
            try:
                await connection.send_text(payload)
            except Exception:
                stale.append(connection)

        for connection in stale:
            self.disconnect(connection)


manager = ConnectionManager()


class ReplyPayload(BaseModel):
    """Payload sent by dashboard to trigger native notification reply on Android."""

    reply_text: str = Field(..., description="Text to send back to sender")
    not_id: str = Field(..., description="Notification ID from incoming payload")
    device_webhook_url: str = Field(
        ...,
        description="MacroDroid webhook URL on the device",
    )


def _pick(payload: dict[str, Any], keys: tuple[str, ...]) -> Optional[Any]:
    """Return the first present payload value from a list of accepted keys."""
    for key in keys:
        if key in payload:
            return payload.get(key)
    return None


def _require_str(value: Any, field_name: str) -> str:
    """Coerce a value to non-empty string or raise a 422-style HTTP error."""
    if value is None:
        raise HTTPException(
            status_code=422,
            detail=f"Missing required field: {field_name}",
        )
    text = str(value).strip()
    if not text:
        raise HTTPException(
            status_code=422,
            detail=f"Field cannot be empty: {field_name}",
        )
    return text


def _safe_str(value: Any, fallback: str) -> str:
    """Best-effort string conversion with fallback for empty values."""
    if value is None:
        return fallback
    text = str(value).strip()
    return text if text else fallback


@router.post("/incoming")
async def handle_incoming(payload: Any = Body(...)) -> dict[str, str]:
    """Phone -> backend -> websocket broadcast for real-time dashboard updates."""
    data: dict[str, Any]
    if isinstance(payload, dict):
        data = payload
    elif isinstance(payload, str):
        # Some MacroDroid setups send raw text body; parse if it is JSON.
        try:
            parsed = json.loads(payload)
            data = parsed if isinstance(parsed, dict) else {"message": payload}
        except Exception:
            data = {"message": payload}
    else:
        data = {}

    sender = _safe_str(
        _pick(data, ("sender", "user", "from", "title", "not_title")),
        "Unknown Sender",
    )
    message = _safe_str(
        _pick(data, ("message", "text", "notification", "content", "body")),
        "(empty notification)",
    )
    not_id_value = _pick(
        data,
        ("not_id", "notification_id", "id", "notId", "notificationId"),
    )
    not_id = _safe_str(
        not_id_value,
        f"auto-{int(datetime.now().timestamp() * 1000)}",
    )
    device_webhook_url = _safe_str(
        _pick(
            data,
            (
                "device_webhook_url",
                "deviceWebhookUrl",
                "reply_webhook_url",
                "replyWebhookUrl",
                "webhook_url",
                "webhookUrl",
            ),
        ),
        "",
    )

    event = {
        "type": "WHATSAPP_NOTIFICATION",
        "sender": sender,
        "content": message,
        "not_id": not_id,
        "device_webhook_url": device_webhook_url,
    }
    await manager.broadcast(event)

    logger.info(
        "Incoming WhatsApp notification sender=%s not_id=%s",
        sender,
        not_id,
    )

    return {"status": "success"}


@router.get("/incoming")
async def incoming_info() -> dict[str, str]:
    """Browser-friendly info endpoint for MacroDroid incoming webhook."""
    return {
        "status": "ok",
        "message": "Use POST with JSON body to submit notifications.",
    }


def _trigger_device_webhook(
    device_webhook_url: str,
    reply_text: str,
    not_id: str,
) -> int:
    """Call MacroDroid webhook with query params in a worker thread."""
    query = urlencode({"reply": reply_text, "id": not_id})
    separator = "&" if "?" in device_webhook_url else "?"
    target_url = f"{device_webhook_url}{separator}{query}"

    req = Request(url=target_url, method="GET")
    with urlopen(req, timeout=10) as response:  # nosec B310
        return int(getattr(response, "status", 200))


@router.post("/reply")
async def send_reply(payload: ReplyPayload) -> dict[str, str]:
    """Dashboard -> backend -> phone webhook to execute native notification reply."""
    try:
        status_code = await asyncio.to_thread(
            _trigger_device_webhook,
            payload.device_webhook_url,
            payload.reply_text,
            payload.not_id,
        )
    except Exception as exc:
        logger.error("Failed to trigger MacroDroid webhook: %s", exc)
        raise HTTPException(status_code=500, detail="Failed to reach device") from exc

    if status_code >= 400:
        raise HTTPException(status_code=500, detail="Device webhook returned an error")

    return {"status": "reply_sent_to_device"}


@router.websocket("/ws")
async def whatsapp_ws(websocket: WebSocket) -> None:
    """WebSocket stream for real-time WhatsApp notification events."""
    await manager.connect(websocket)
    try:
        while True:
            # Keep connection alive and allow optional client pings/messages.
            await websocket.receive_text()
    except WebSocketDisconnect:
        manager.disconnect(websocket)
    except Exception:
        manager.disconnect(websocket)
