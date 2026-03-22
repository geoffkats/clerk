import { request } from "../request";
import type {
  MCPClientInfo,
  MCPClientCreateRequest,
  MCPClientUpdateRequest,
} from "../types";

export interface GoogleCredential {
  client_id: string;
  client_secret: string;
  redirect_uri?: string;
}

export interface MCPAuthStatus {
  google_workspace: {
    authenticated: boolean;
    email?: string;
    last_refresh?: string;
    error?: string;
  };
}

export interface GoogleWorkspaceStatus {
  configured: boolean;
  email?: string;
}

export const mcpApi = {
  /**
   * List all MCP clients
   */
  listMCPClients: () => request<MCPClientInfo[]>("/mcp"),

  /**
   * Get details of a specific MCP client
   */
  getMCPClient: (clientKey: string) =>
    request<MCPClientInfo>(`/mcp/${encodeURIComponent(clientKey)}`),

  /**
   * Create a new MCP client
   */
  createMCPClient: (body: MCPClientCreateRequest) =>
    request<MCPClientInfo>("/mcp", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  /**
   * Update an existing MCP client
   */
  updateMCPClient: (clientKey: string, body: MCPClientUpdateRequest) =>
    request<MCPClientInfo>(`/mcp/${encodeURIComponent(clientKey)}`, {
      method: "PUT",
      body: JSON.stringify(body),
    }),

  /**
   * Toggle MCP client enabled status
   */
  toggleMCPClient: (clientKey: string) =>
    request<MCPClientInfo>(`/mcp/${encodeURIComponent(clientKey)}/toggle`, {
      method: "PATCH",
    }),

  /**
   * Delete an MCP client
   */
  deleteMCPClient: (clientKey: string) =>
    request<{ message: string }>(`/mcp/${encodeURIComponent(clientKey)}`, {
      method: "DELETE",
    }),

  /**
   * Check authentication status
   */
  getAuthStatus: () => request<MCPAuthStatus>("/mcp-auth/auth-status"),

  /**
   * Save Google OAuth credentials and trigger auth flow
   */
  authenticateGoogle: (credentials: GoogleCredential) =>
    request<{ auth_url: string; auth_code?: string }>(
      "/mcp-auth/authenticate-google",
      {
        method: "POST",
        body: JSON.stringify(credentials),
      }
    ),

  /**
   * Complete OAuth flow with authorization code
   */
  completeGoogleAuth: (authCode: string) =>
    request<{ success: boolean; email: string }>(
      "/mcp-auth/complete-google-auth",
      {
        method: "POST",
        body: JSON.stringify({ code: authCode }),
      }
    ),

  /**
   * Check if Google Workspace is configured
   */
  isGoogleWorkspaceConfigured: () =>
    request<GoogleWorkspaceStatus>(
      "/mcp-auth/google-workspace-status"
    ),
};
