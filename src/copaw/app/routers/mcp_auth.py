"""MCP authentication and configuration API endpoints."""

import os
import json
import hashlib
import secrets
import base64
from pathlib import Path
from typing import Optional, Dict, Any
from urllib.parse import urlparse, parse_qs
from pydantic import BaseModel, Field
from fastapi import APIRouter, HTTPException

router = APIRouter(prefix="/mcp-auth", tags=["mcp-auth"])

# Configuration
COPAW_HOME = Path.home() / ".copaw"
GOOGLE_TOKEN_PATH = COPAW_HOME / "token.json"
GOOGLE_CREDENTIALS_PATH = COPAW_HOME / "credentials.json"
GOOGLE_OAUTH_STATE_PATH = COPAW_HOME / "oauth_state.json"


class GoogleCredentialRequest(BaseModel):
    """Request to authenticate with Google."""

    client_id: str = Field(..., description="Google OAuth Client ID")
    client_secret: str = Field(..., description="Google OAuth Client Secret")
    redirect_uri: Optional[str] = Field(
        default="http://localhost", description="OAuth redirect URI"
    )


class AuthCompleteRequest(BaseModel):
    """Request to complete OAuth flow with authorization code."""

    code: str = Field(..., description="Authorization code from Google")
    state: Optional[str] = Field(default=None, description="OAuth state from callback")


class MCPAuthStatus(BaseModel):
    """Current MCP authentication status."""

    google_workspace: Dict[str, Any] = Field(
        default_factory=lambda: {
            "authenticated": False,
            "email": None,
            "last_refresh": None,
            "error": None,
        }
    )


class GoogleWorkspaceStatus(BaseModel):
    """Google Workspace configuration status."""

    configured: bool = Field(..., description="Whether Google auth is configured")
    email: Optional[str] = Field(default=None, description="Authenticated email")


@router.get("/auth-status")
async def get_auth_status() -> MCPAuthStatus:
    """Check current MCP authentication status."""
    try:
        status = {"authenticated": False, "email": None, "last_refresh": None, "error": None}
        
        if GOOGLE_TOKEN_PATH.exists():
            try:
                with open(GOOGLE_TOKEN_PATH, "r") as f:
                    token_data = json.load(f)
                    status["authenticated"] = True
                    status["email"] = token_data.get("email", "unknown@example.com")
                    status["last_refresh"] = token_data.get("expires_at")
            except Exception as e:
                status["error"] = f"Invalid token file: {str(e)}"
        
        return MCPAuthStatus(google_workspace=status)
    
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to check auth status: {str(e)}")


@router.post("/authenticate-google")
async def authenticate_google(request: GoogleCredentialRequest) -> dict:
    """Start Google OAuth flow and return authorization URL."""
    try:
        # Local desktop OAuth callback uses http://localhost.
        os.environ.setdefault("OAUTHLIB_INSECURE_TRANSPORT", "1")

        # Try to import Google auth libraries at runtime
        try:
            from google_auth_oauthlib.flow import Flow
        except ImportError:
            raise HTTPException(
                status_code=500,
                detail="Google auth libraries not installed. Install google-auth-oauthlib."
            )
        
        # Save credentials temporarily
        COPAW_HOME.mkdir(parents=True, exist_ok=True)
        redirect_uri = request.redirect_uri or "http://localhost"
        credentials = {
            "installed": {
                "client_id": request.client_id,
                "client_secret": request.client_secret,
                "redirect_uris": [redirect_uri],
                "auth_uri": "https://accounts.google.com/o/oauth2/auth",
                "token_uri": "https://oauth2.googleapis.com/token"
            }
        }
        
        with open(GOOGLE_CREDENTIALS_PATH, "w") as f:
            json.dump(credentials, f)
        
        scopes = [
            "openid",
            "https://www.googleapis.com/auth/userinfo.email",
            "https://www.googleapis.com/auth/userinfo.profile",
            "https://www.googleapis.com/auth/gmail.modify",
            "https://www.googleapis.com/auth/gmail.send",
            "https://www.googleapis.com/auth/calendar",
            "https://www.googleapis.com/auth/spreadsheets",
            "https://www.googleapis.com/auth/documents",
            "https://www.googleapis.com/auth/drive",
            "https://www.googleapis.com/auth/contacts",
        ]

        # Match working helper scripts: use Flow.from_client_config with explicit redirect URI.
        flow = Flow.from_client_config(
            credentials,
            scopes=scopes,
            redirect_uri=redirect_uri,
        )
        
        # Get authorization URL with explicit PKCE to avoid "Missing code verifier" on token exchange.
        code_verifier = base64.urlsafe_b64encode(secrets.token_bytes(32)).rstrip(b"=").decode("ascii")
        code_challenge = base64.urlsafe_b64encode(
            hashlib.sha256(code_verifier.encode("ascii")).digest()
        ).rstrip(b"=").decode("ascii")

        auth_uri, state = flow.authorization_url(
            prompt="consent",
            access_type="offline",
            include_granted_scopes="true",
            code_challenge=code_challenge,
            code_challenge_method="S256",
        )

        # Persist minimal state required to complete the second step.
        with open(GOOGLE_OAUTH_STATE_PATH, "w", encoding="utf-8") as f:
            json.dump(
                {
                    "state": state,
                    "redirect_uri": redirect_uri,
                    "code_verifier": code_verifier,
                },
                f,
            )
        
        return {
            "auth_url": auth_uri,
            "state": state,
            "redirect_uri": redirect_uri,
            "message": "Open this URL in your browser to authorize"
        }
    
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to start OAuth flow: {str(e)}")


@router.post("/complete-google-auth")
async def complete_google_auth(request: AuthCompleteRequest) -> dict:
    """Complete Google OAuth flow with authorization code."""
    try:
        # Local desktop OAuth callback uses http://localhost.
        os.environ.setdefault("OAUTHLIB_INSECURE_TRANSPORT", "1")

        try:
            from google_auth_oauthlib.flow import Flow
        except ImportError:
            raise HTTPException(status_code=500, detail="Google auth libraries not installed")
        
        if not GOOGLE_CREDENTIALS_PATH.exists():
            raise HTTPException(status_code=400, detail="No credentials found. Start authentication first.")

        if not GOOGLE_OAUTH_STATE_PATH.exists():
            raise HTTPException(status_code=400, detail="OAuth state missing. Start authentication first.")
        
        with open(GOOGLE_CREDENTIALS_PATH, "r") as f:
            credentials_config = json.load(f)

        with open(GOOGLE_OAUTH_STATE_PATH, "r", encoding="utf-8") as f:
            oauth_meta = json.load(f)

        redirect_uri = oauth_meta.get("redirect_uri") or "http://localhost"
        oauth_state = request.state or oauth_meta.get("state")
        code_verifier = oauth_meta.get("code_verifier")

        # Accept either raw auth code or full callback URL pasted from the browser.
        raw_input = request.code.strip()
        incoming_code = raw_input
        incoming_state = request.state
        is_callback_url = raw_input.startswith("http://") or raw_input.startswith("https://")
        if is_callback_url:
            parsed = urlparse(raw_input)
            query = parse_qs(parsed.query)
            extracted_code = (query.get("code") or [None])[0]
            extracted_state = (query.get("state") or [None])[0]
            if not extracted_code:
                raise HTTPException(
                    status_code=400,
                    detail="Callback URL does not contain a 'code' parameter.",
                )
            incoming_code = extracted_code
            if extracted_state:
                incoming_state = extracted_state

        if incoming_state:
            oauth_state = incoming_state

        if not oauth_state:
            raise HTTPException(
                status_code=400,
                detail="OAuth state missing. Start authentication again.",
            )
        
        flow = Flow.from_client_config(
            credentials_config,
            scopes=[
                "openid",
                "https://www.googleapis.com/auth/userinfo.email",
                "https://www.googleapis.com/auth/userinfo.profile",
                "https://www.googleapis.com/auth/gmail.modify",
                "https://www.googleapis.com/auth/gmail.send",
                "https://www.googleapis.com/auth/calendar",
                "https://www.googleapis.com/auth/spreadsheets",
                "https://www.googleapis.com/auth/documents",
                "https://www.googleapis.com/auth/drive",
                "https://www.googleapis.com/auth/contacts",
            ],
            redirect_uri=redirect_uri,
            state=oauth_state,
        )
        
        # Exchange authorization code for tokens.
        # code_verifier is required because we sent a code_challenge in the auth URL (PKCE S256).
        # If the user pasted the full callback URL, use authorization_response directly.
        if is_callback_url:
            flow.fetch_token(authorization_response=raw_input, code_verifier=code_verifier)
        else:
            flow.fetch_token(code=incoming_code, code_verifier=code_verifier)
        creds = flow.credentials
        
        # Fetch the authenticated user's email via Google userinfo endpoint.
        try:
            import urllib.request
            req = urllib.request.Request(
                "https://www.googleapis.com/oauth2/v1/userinfo?alt=json",
                headers={"Authorization": f"Bearer {creds.token}"},
            )
            with urllib.request.urlopen(req) as resp:
                userinfo = json.loads(resp.read().decode())
            email = userinfo.get("email", "")
        except Exception:
            email = ""

        # Save credentials to token.json
        COPAW_HOME.mkdir(parents=True, exist_ok=True)
        with open(GOOGLE_TOKEN_PATH, "w") as f:
            json.dump(
                {
                    "token": creds.token,
                    "refresh_token": creds.refresh_token,
                    "token_uri": creds.token_uri,
                    "client_id": creds.client_id,
                    "client_secret": creds.client_secret,
                    "scopes": list(creds.scopes or []),
                    "email": email,
                },
                f,
                indent=2,
            )

        # OAuth state is one-time use.
        try:
            GOOGLE_OAUTH_STATE_PATH.unlink(missing_ok=True)
        except Exception:
            pass
        
        return {
            "success": True,
            "email": email,
            "message": f"Successfully authenticated as {email}"
        }
    
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to complete authentication: {str(e)}")


@router.get("/google-workspace-status")
async def get_google_workspace_status() -> GoogleWorkspaceStatus:
    """Check if Google Workspace is configured and authenticated."""
    try:
        if not GOOGLE_TOKEN_PATH.exists():
            return GoogleWorkspaceStatus(configured=False, email=None)
        
        try:
            with open(GOOGLE_TOKEN_PATH, "r") as f:
                token_data = json.load(f)
                email = token_data.get("email")
                
                # Try to check if valid
                if "refresh_token" in token_data:
                    return GoogleWorkspaceStatus(configured=True, email=email or "authenticated@example.com")
        except Exception:
            pass
        
        return GoogleWorkspaceStatus(configured=False, email=None)
    
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to check status: {str(e)}")
