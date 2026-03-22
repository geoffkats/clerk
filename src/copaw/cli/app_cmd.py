# -*- coding: utf-8 -*-
from __future__ import annotations

import logging
import os
import sys

import click
import uvicorn

from ..constant import LOG_LEVEL_ENV
from ..config.utils import write_last_api
from ..utils.logging import setup_logger, SuppressPathAccessLogFilter


_BIND_HOSTS = {
    "local": "127.0.0.1",
    "lan": "0.0.0.0",
}


@click.command("app")
@click.pass_context
@click.option(
    "--host",
    default=None,
    help="Bind host",
)
@click.option(
    "--port",
    default=None,
    type=int,
    help="Bind port",
)
@click.option(
    "--bind",
    "bind_mode",
    type=click.Choice(["local", "lan"], case_sensitive=False),
    default=None,
    help="Bind preset: local=127.0.0.1, lan=0.0.0.0",
)
@click.option("--reload", is_flag=True, help="Enable auto-reload (dev only)")
@click.option(
    "--workers",
    default=1,
    type=int,
    show_default=True,
    help="Worker processes",
)
@click.option(
    "--log-level",
    default="info",
    type=click.Choice(
        ["critical", "error", "warning", "info", "debug", "trace"],
        case_sensitive=False,
    ),
    show_default=True,
    help="Log level",
)
@click.option(
    "--hide-access-paths",
    multiple=True,
    default=("/console/push-messages",),
    show_default=True,
    help="Path substrings to hide from uvicorn access log (repeatable).",
)
def app_cmd(
    ctx: click.Context,
    host: str,
    port: int,
    bind_mode: str | None,
    reload: bool,
    workers: int,
    log_level: str,
    hide_access_paths: tuple[str, ...],
) -> None:
    """Run CoPaw FastAPI app."""
    saved_host = ctx.obj.get("host") if ctx.obj else None
    saved_port = ctx.obj.get("port") if ctx.obj else None
    if bind_mode:
        host = _BIND_HOSTS[bind_mode.lower()]
    else:
        host = host or saved_host or _BIND_HOSTS["local"]
    port = port or saved_port or 8088

    # Persist last used host/port for other terminals
    write_last_api(host, port)
    os.environ[LOG_LEVEL_ENV] = log_level
    setup_logger(log_level)
    if log_level in ("debug", "trace"):
        from .main import log_init_timings

        log_init_timings()

    paths = [p for p in hide_access_paths if p]
    if paths:
        logging.getLogger("uvicorn.access").addFilter(
            SuppressPathAccessLogFilter(paths),
        )

    app_target: str | object = "copaw.app._app:app"
    # In frozen executables (PyInstaller), string-based module resolution can fail.
    # Import the ASGI app directly to avoid runtime import-string lookup issues.
    if getattr(sys, "frozen", False):
        from ..app._app import app as fastapi_app

        app_target = fastapi_app

    uvicorn.run(
        app_target,
        host=host,
        port=port,
        reload=reload,
        workers=workers,
        log_level=log_level,
    )
