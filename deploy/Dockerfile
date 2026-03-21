# -----------------------------------------------------------------------------
# Stage 1: build console frontend (dist not committed in repo).
# -----------------------------------------------------------------------------
FROM node:20-slim AS console-builder
WORKDIR /app/console
# Copy lockfile first for layer caching — npm install only reruns when deps change.
COPY console/package.json console/package-lock.json ./
RUN npm ci --include=dev
COPY console/ ./
RUN npm run build

# -----------------------------------------------------------------------------
# Stage 2: Python runtime — node is NOT needed at runtime; use python:slim.
# -----------------------------------------------------------------------------
FROM python:3.12-slim

ENV NODE_ENV=production \
    WORKSPACE_DIR=/app \
    COPAW_WORKING_DIR=/app/working \
    # Playwright: use the system Chromium installed below.
    PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=/usr/bin/chromium \
    PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1 \
    COPAW_RUNNING_IN_CONTAINER=1

ARG COPAW_ENABLED_CHANNELS="dingtalk,feishu,qq,console"
ENV COPAW_ENABLED_CHANNELS=${COPAW_ENABLED_CHANNELS}

ARG DEBIAN_FRONTEND=noninteractive

# All system packages in one layer with --no-install-recommends to minimise bloat.
# build-essential is needed to compile native Python extensions; we purge it
# after pip install in the next RUN so it does not end up in the final layer.
RUN apt-get update && apt-get install -y --no-install-recommends \
    curl \
    git \
    supervisor \
    gettext-base \
    xvfb \
    dbus-x11 \
    fonts-wqy-zenhei \
    fonts-wqy-microhei \
    chromium \
    libx11-xcb1 \
    libxcomposite1 \
    libxdamage1 \
    libxext6 \
    libxfixes3 \
    libxi6 \
    libxtst6 \
    libnss3 \
    libglib2.0-0 \
    libdrm2 \
    libgbm1 \
    libasound2 \
    fonts-liberation \
    libu2f-udev \
  && sed -i 's/^CHROMIUM_FLAGS=""/CHROMIUM_FLAGS="--no-sandbox"/' /usr/bin/chromium \
  && rm -rf /var/lib/apt/lists/*

WORKDIR ${WORKSPACE_DIR}

RUN python3 -m venv venv
ENV PATH="/app/venv/bin:$PATH"

# ---- Layer-cached pip install -----------------------------------------------
# Copy only the files pip needs to resolve and build the package.  This layer
# is only invalidated when pyproject.toml / setup.py / src/ actually change,
# not on every unrelated file edit.
COPY pyproject.toml setup.py ./
COPY src/ ./src/
# Inject console dist before pip install so package-data is bundled correctly.
COPY --from=console-builder /app/console/dist/ ./src/copaw/console/

# Install build-essential, compile extensions, then purge it — all in one RUN
# so the compiler toolchain is never committed to a permanent layer.
RUN apt-get update && apt-get install -y --no-install-recommends build-essential \
  && pip install --no-cache-dir . \
  && apt-get purge -y --auto-remove build-essential \
  && rm -rf /var/lib/apt/lists/* /tmp/* /root/.cache

# Install Google Workspace MCP server dependencies
COPY google-workspace-mcp-server/pyproject.toml ./google-workspace-mcp-server/
COPY google-workspace-mcp-server/src/ ./google-workspace-mcp-server/src/
RUN pip install --no-cache-dir \
    google-api-python-client \
    google-auth-httplib2 \
    google-auth-oauthlib \
    mcp \
  && cd google-workspace-mcp-server \
  && pip install --no-cache-dir . \
  && cd ..
# -----------------------------------------------------------------------------

# Copy remaining app files (config, deploy/, working/, etc.).
# src/ is overwritten here but the package is already installed in the venv.
COPY . ./

# Ensure the bundled working snapshot exists; initialize only as a fallback.
RUN mkdir -p /app/working \
  && if [ ! -f /app/working/config.json ]; then copaw init --defaults --accept-security; fi

# CoPaw app port (default 8088). Override at runtime with -e COPAW_PORT=3000.
ENV COPAW_PORT=8088

COPY deploy/config/supervisord.conf.template /etc/supervisor/conf.d/supervisord.conf.template
COPY --chmod=755 deploy/entrypoint.sh /entrypoint.sh
# Strip Windows CRLF line endings so the shebang works on Linux regardless of checkout platform.
RUN sed -i 's/\r$//' /entrypoint.sh

EXPOSE 8088

CMD ["/entrypoint.sh"]
