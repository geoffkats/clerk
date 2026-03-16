# -*- coding: utf-8 -*-
"""DroidClaw Android automation API endpoints."""

import json
import logging
from typing import Optional
from pathlib import Path

from fastapi import APIRouter, HTTPException, Body
from pydantic import BaseModel, Field

from ...agents.tools.droidclaw import execute_android_task, droidclaw_power, droidclaw_status

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/droidclaw", tags=["droidclaw"])


def _tool_text(result) -> str:
    """Extract plain text from AgentScope ToolResponse content blocks."""
    try:
        if not result or not getattr(result, "content", None):
            return ""
        block = result.content[0]
        if isinstance(block, dict):
            return str(block.get("text", ""))
        return getattr(block, "text", str(block))
    except Exception:
        return str(result)


def _tool_ok(result) -> bool:
    """Read success flag from ToolResponse metadata."""
    metadata = getattr(result, "metadata", None) or {}
    return bool(metadata.get("ok", False))


class ExecuteTaskRequest(BaseModel):
    """Request model for executing Android task."""
    goal: str = Field(..., description="Natural language task goal")
    max_steps: Optional[int] = Field(30, description="Maximum automation steps")
    timeout: Optional[int] = Field(300, description="Timeout in seconds")
    device_id: Optional[str] = Field(None, description="Specific device ID")


class TaskResponse(BaseModel):
    """Response model for task execution."""
    success: bool = Field(..., description="Whether task succeeded")
    message: str = Field(..., description="Result message")
    steps_executed: int = Field(0, description="Number of steps executed")
    final_state: dict = Field(default_factory=dict, description="Final device state")
    log_path: str = Field("", description="Path to session log")


class PowerRequest(BaseModel):
    """Request model for power control."""
    mode: str = Field(..., description="Power mode: 'on', 'off', or 'status'")


class PowerResponse(BaseModel):
    """Response model for power control."""
    enabled: bool = Field(..., description="Current power state")
    state_file: str = Field(..., description="Path to state file")
    message: str = Field(..., description="Status message")


@router.post(
    "/execute",
    response_model=TaskResponse,
    summary="Execute Android task",
    description="Execute an automation task on connected Android device"
)
async def execute_task(request: ExecuteTaskRequest = Body(...)) -> TaskResponse:
    """Execute an Android automation task."""
    try:
        logger.info(f"Executing task: {request.goal}")
        
        result = await execute_android_task(
            goal=request.goal,
            max_steps=request.max_steps,
            timeout=request.timeout,
            device_id=request.device_id,
        )
        
        response_message = _tool_text(result)
        response_metadata = result.metadata if hasattr(result, 'metadata') and result.metadata else {}
        response_ok = _tool_ok(result)
        
        return TaskResponse(
            success=response_ok,
            message=response_message,
            steps_executed=response_metadata.get('steps_executed', 0),
            final_state=response_metadata.get('final_state', {}),
            log_path=response_metadata.get('log_path', ''),
        )
        
    except Exception as exc:
        logger.error(f"Task execution failed: {exc}")
        raise HTTPException(status_code=500, detail=str(exc)) from exc


@router.post(
    "/power",
    response_model=PowerResponse,
    summary="Control DroidClaw power",
    description="Turn DroidClaw on/off or check status"
)
async def control_power(request: PowerRequest = Body(...)) -> PowerResponse:
    """Control DroidClaw power state."""
    try:
        logger.info(f"Power control: {request.mode}")
        
        result = await droidclaw_power(mode=request.mode)
        
        response_message = _tool_text(result)
        response_metadata = result.metadata if hasattr(result, 'metadata') and result.metadata else {}
        
        return PowerResponse(
            enabled=response_metadata.get('enabled', False),
            state_file=response_metadata.get('state_file', ''),
            message=response_message,
        )
        
    except Exception as exc:
        logger.error(f"Power control failed: {exc}")
        raise HTTPException(status_code=500, detail=str(exc)) from exc


@router.get(
    "/status",
    summary="Check DroidClaw status",
    description="Get current DroidClaw and device status"
)
async def get_status():
    """Check DroidClaw system status."""
    try:
        logger.info("Checking DroidClaw status")
        
        result = await droidclaw_status()
        
        response_message = _tool_text(result)
        response_metadata = result.metadata if hasattr(result, 'metadata') and result.metadata else {}
        
        return {
            "success": _tool_ok(result),
            "message": response_message,
            "metadata": response_metadata,
        }
        
    except Exception as exc:
        logger.error(f"Status check failed: {exc}")
        raise HTTPException(status_code=500, detail=str(exc)) from exc


@router.post(
    "/settings",
    summary="Save DroidClaw settings",
    description="Save LLM provider and configuration to .env file"
)
async def save_settings(settings: dict = Body(...)):
    """Save DroidClaw settings to .env file."""
    try:
        logger.info(f"Saving settings: {list(settings.keys())}")
        
        # Find .env file
        current_dir = Path(__file__).parent
        project_root = current_dir.parent.parent.parent
        env_file = project_root / "agents" / "droidclaw" / ".env"
        
        if not env_file.exists():
            raise FileNotFoundError(f".env not found at {env_file}")
        
        content = env_file.read_text(encoding='utf-8')
        lines = content.split('\n')
        
        setting_map = {
            'llmProvider': 'LLM_PROVIDER',
            'groqApiKey': 'GROQ_API_KEY',
            'ollamaBaseUrl': 'OLLAMA_BASE_URL',
            'ollamaModel': 'OLLAMA_MODEL',
            'maxSteps': 'MAX_STEPS',
            'stepDelay': 'STEP_DELAY',
            'visionMode': 'VISION_MODE',
            'maxElements': 'MAX_ELEMENTS',
        }
        
        for i, line in enumerate(lines):
            for setting_key, env_key in setting_map.items():
                if settings.get(setting_key) and line.startswith(env_key + '='):
                    lines[i] = f"{env_key}={settings[setting_key]}"
                    logger.info(f"Updated {env_key} to {settings[setting_key]}")
        
        env_file.write_text('\n'.join(lines), encoding='utf-8')
        
        return {
            "success": True,
            "message": "Settings saved successfully",
            "env_file": str(env_file),
        }
        
    except Exception as exc:
        logger.error(f"Failed to save settings: {exc}")
        raise HTTPException(status_code=500, detail=str(exc)) from exc
