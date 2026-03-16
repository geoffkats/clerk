# -*- coding: utf-8 -*-
"""DroidClaw Android automation tool for CoPaw."""

import asyncio
import json
import logging
import os
import subprocess
from pathlib import Path
from typing import Optional
from datetime import datetime

from agentscope.tool import ToolResponse
from agentscope.message import TextBlock

logger = logging.getLogger(__name__)

# State file location
STATE_FILE = Path.home() / ".copaw" / "droidclaw_state.json"


def _resp(text: str, ok: bool, metadata: Optional[dict] = None) -> ToolResponse:
    """Build a ToolResponse with a consistent shape expected by AgentScope."""
    data = metadata.copy() if metadata else {}
    data["ok"] = ok
    return ToolResponse(
        content=[
            TextBlock(
                type="text",
                text=text,
            ),
        ],
        metadata=data,
    )


def _ensure_state_file() -> None:
    """Create default state file if missing."""
    if STATE_FILE.exists():
        return
    STATE_FILE.parent.mkdir(parents=True, exist_ok=True)
    STATE_FILE.write_text(
        json.dumps({
            "enabled": False,
            "last_updated": datetime.now().isoformat()
        }),
        encoding="utf-8"
    )


def _read_state() -> dict:
    """Read power state from file."""
    _ensure_state_file()
    try:
        return json.loads(STATE_FILE.read_text(encoding="utf-8"))
    except Exception as e:
        logger.error(f"Failed to read state: {e}")
        return {"enabled": False}


def _write_state(enabled: bool) -> None:
    """Write power state to file."""
    _ensure_state_file()
    STATE_FILE.write_text(
        json.dumps({
            "enabled": enabled,
            "last_updated": datetime.now().isoformat()
        }),
        encoding="utf-8"
    )


async def droidclaw_power(mode: str) -> ToolResponse:
    """Control DroidClaw power state.
    
    Args:
        mode: 'on', 'off', or 'status'
        
    Returns:
        ToolResponse with power state info
    """
    state = _read_state()
    
    if mode == "status":
        return _resp(
            text=f"DroidClaw is {'ON' if state['enabled'] else 'OFF'}",
            ok=True,
            metadata={
                "enabled": state["enabled"],
                "state_file": str(STATE_FILE),
                "last_updated": state.get("last_updated", "unknown"),
            },
        )
    
    elif mode == "on":
        _write_state(True)
        return _resp(
            text="DroidClaw enabled",
            ok=True,
            metadata={"enabled": True, "state_file": str(STATE_FILE)},
        )
    
    elif mode == "off":
        _write_state(False)
        return _resp(
            text="DroidClaw disabled",
            ok=True,
            metadata={"enabled": False, "state_file": str(STATE_FILE)},
        )
    
    else:
        return _resp(
            text=f"Invalid mode: {mode}. Use 'on', 'off', or 'status'",
            ok=False,
        )


async def droidclaw_status() -> ToolResponse:
    """Check DroidClaw system status.
    
    Returns:
        ToolResponse with system diagnostics
    """
    state = _read_state()
    
    # Check if enabled
    if not state["enabled"]:
        return _resp(
            text="DroidClaw is OFF. Enable it first with power control.",
            ok=False,
            metadata={"enabled": False},
        )
    
    # Find DroidClaw directory
    project_root = Path(__file__).parent.parent.parent.parent.parent
    droidclaw_dir = project_root / "agents" / "droidclaw"
    
    if not droidclaw_dir.exists():
        return _resp(
            text=f"DroidClaw not found at {droidclaw_dir}",
            ok=False,
            metadata={"enabled": True, "droidclaw_installed": False},
        )
    
    # Check Bun
    bun_path = Path.home() / ".bun" / "bin" / "bun.exe"
    bun_installed = bun_path.exists()
    
    # Check ADB and device
    try:
        result = subprocess.run(
            ["adb", "devices"],
            capture_output=True,
            text=True,
            timeout=5
        )
        devices_output = result.stdout
        device_lines = [line for line in devices_output.split('\n') if '\tdevice' in line]
        device_connected = len(device_lines) > 0
        
        if device_connected:
            device_name = device_lines[0].split('\t')[0]
            # Get resolution
            res_result = subprocess.run(
                ["adb", "-s", device_name, "shell", "wm", "size"],
                capture_output=True,
                text=True,
                timeout=5
            )
            resolution_match = res_result.stdout.strip().split(': ')[-1] if res_result.returncode == 0 else "unknown"
        else:
            device_name = None
            resolution_match = None
    except Exception as e:
        logger.error(f"Failed to check ADB: {e}")
        device_connected = False
        device_name = None
        resolution_match = None
    
    # Build status message
    status_parts = []
    if bun_installed:
        status_parts.append("✓ Bun runtime installed")
    else:
        status_parts.append("✗ Bun not found")
    
    if device_connected:
        status_parts.append(f"✓ Device connected: {device_name}")
        if resolution_match:
            status_parts.append(f"✓ Resolution: {resolution_match}")
    else:
        status_parts.append("✗ No Android device connected")
    
    all_ok = bun_installed and device_connected
    
    return _resp(
        text=" | ".join(status_parts),
        ok=all_ok,
        metadata={
            "enabled": True,
            "bun_installed": bun_installed,
            "device_connected": device_connected,
            "device_name": device_name,
            "resolution": resolution_match,
        },
    )


async def execute_android_task(
    goal: str,
    max_steps: Optional[int] = 30,
    timeout: Optional[int] = 300,
    device_id: Optional[str] = None
) -> ToolResponse:
    """Execute Android automation task using DroidClaw.
    
    Args:
        goal: Natural language task description
        max_steps: Maximum automation steps
        timeout: Timeout in seconds
        device_id: Specific device ID (optional)
        
    Returns:
        ToolResponse with execution results
    """
    # Check power state
    state = _read_state()
    if not state["enabled"]:
        return _resp(
            text="DroidClaw is OFF. Enable it first.",
            ok=False,
        )
    
    # Find DroidClaw directory
    project_root = Path(__file__).parent.parent.parent.parent.parent
    droidclaw_dir = project_root / "agents" / "droidclaw"
    
    if not droidclaw_dir.exists():
        return _resp(
            text=f"DroidClaw not found at {droidclaw_dir}",
            ok=False,
        )
    
    # Check Bun
    bun_path = Path.home() / ".bun" / "bin" / "bun.exe"
    if not bun_path.exists():
        return _resp(
            text="Bun runtime not found. Install Bun first.",
            ok=False,
        )
    
    # Check device
    try:
        result = subprocess.run(
            ["adb", "devices"],
            capture_output=True,
            text=True,
            timeout=5
        )
        device_lines = [line for line in result.stdout.split('\n') if '\tdevice' in line]
        if not device_lines:
            return _resp(
                text="No Android device connected",
                ok=False,
            )
        
        target_device = device_id if device_id else device_lines[0].split('\t')[0]
        
        # Get device resolution
        res_result = subprocess.run(
            ["adb", "-s", target_device, "shell", "wm", "size"],
            capture_output=True,
            text=True,
            timeout=5
        )
        device_resolution = res_result.stdout.strip().split(': ')[-1] if res_result.returncode == 0 else "800x1280"
        
    except Exception as e:
        return _resp(
            text=f"Failed to check device: {e}",
            ok=False,
        )
    
    # Read .env for current config
    env_file = droidclaw_dir / ".env"
    env_vars = os.environ.copy()
    
    if env_file.exists():
        with open(env_file, 'r', encoding='utf-8') as f:
            for line in f:
                line = line.strip()
                if line and not line.startswith('#') and '=' in line:
                    key, value = line.split('=', 1)
                    env_vars[key.strip()] = value.strip()
    
    # Set resolution environment variables
    env_vars['BASE_RESOLUTION'] = '800x1280'
    env_vars['DEVICE_RESOLUTION'] = device_resolution
    
    # Execute kernel
    try:
        kernel_path = droidclaw_dir / "src" / "kernel.ts"
        
        proc = await asyncio.create_subprocess_exec(
            str(bun_path),
            "run",
            str(kernel_path),
            goal,
            str(max_steps),
            cwd=str(droidclaw_dir),
            env=env_vars,
            stdout=asyncio.subprocess.PIPE,
            stderr=asyncio.subprocess.PIPE
        )
        
        try:
            stdout, stderr = await asyncio.wait_for(proc.communicate(), timeout=timeout)
        except asyncio.TimeoutError:
            proc.kill()
            await proc.wait()
            return _resp(
                text=f"Task timed out after {timeout} seconds",
                ok=False,
            )
        
        stdout_text = stdout.decode('utf-8', errors='replace')
        stderr_text = stderr.decode('utf-8', errors='replace')
        
        # Parse output for step count
        lines = stdout_text.split('\n')
        step_count = len([l for l in lines if l.strip().startswith('Step')])
        
        success = proc.returncode == 0
        
        # Save log
        logs_dir = droidclaw_dir / "logs"
        logs_dir.mkdir(exist_ok=True)
        log_file = logs_dir / f"session_{datetime.now().strftime('%Y%m%d_%H%M%S')}.log"
        log_file.write_text(
            f"=== Task: {goal} ===\n\n{stdout_text}\n\n=== Errors ===\n{stderr_text}",
            encoding='utf-8'
        )
        
        return _resp(
            text=f"Task {'completed' if success else 'failed'}: {goal}",
            ok=success,
            metadata={
                "steps_executed": step_count,
                "log_path": str(log_file),
                "device": target_device,
                "resolution": device_resolution,
                "final_state": {"returncode": proc.returncode},
            },
        )
        
    except Exception as e:
        logger.error(f"Execution failed: {e}")
        return _resp(
            text=f"Execution error: {e}",
            ok=False,
        )
