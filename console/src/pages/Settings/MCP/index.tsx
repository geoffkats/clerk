import { useState, useEffect, useRef } from "react";
import {
  Card,
  Form,
  Input,
  Button,
  Alert,
  Modal,
} from "@agentscope-ai/design";
import { mcpApi } from "../../../api/modules/mcp";
import styles from "./index.module.less";

interface GoogleCredentials {
  client_id: string;
  client_secret: string;
  redirect_uri?: string;
}

export default function MCPSettingsPage() {
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [checkingStatus, setCheckingStatus] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [email, setEmail] = useState<string>("");
  const [error, setError] = useState<string>("");
  const [authenticatingStep, setAuthenticatingStep] = useState<
    "input" | "browser" | "complete"
  >("input");
  const [authUrl, setAuthUrl] = useState<string>("");
  const [codeModalOpen, setCodeModalOpen] = useState(false);
  const [codeInput, setCodeInput] = useState("");
  const codeInputRef = useRef<HTMLInputElement>(null);

  // Check if already authenticated on mount
  useEffect(() => {
    const checkStatus = async () => {
      try {
        const status = await mcpApi.isGoogleWorkspaceConfigured();
        if (status.configured) {
          setAuthenticated(true);
          setEmail(status.email || "");
        }
      } catch (err) {
        console.error("Failed to check auth status:", err);
      } finally {
        setCheckingStatus(false);
      }
    };

    checkStatus();
  }, []);

  const handleSubmitCredentials = async (values: GoogleCredentials) => {
    setLoading(true);
    setError("");
    try {
      const result = await mcpApi.authenticateGoogle(values);
      setAuthUrl(result.auth_url);
      setAuthenticatingStep("browser");
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : "Unknown error";
      setError(
        `Failed to start OAuth flow: ${errorMsg}. Check your credentials.`
      );
      console.error("OAuth error:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleCompleteAuth = () => {
    setCodeInput("");
    setCodeModalOpen(true);
    setTimeout(() => codeInputRef.current?.focus(), 100);
  };

  const handleCodeSubmit = async () => {
    if (!codeInput.trim()) {
      setError("Authorization code is required");
      return;
    }
    setCodeModalOpen(false);
    setLoading(true);
    setError("");
    try {
      const result = await mcpApi.completeGoogleAuth(codeInput.trim());
      setAuthenticated(true);
      setEmail(result.email);
      setAuthenticatingStep("input");
      setAuthUrl("");
      setCodeInput("");
      form.resetFields();
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : "Unknown error";
      setError(`Failed to complete authentication: ${errorMsg}`);
      console.error("Auth completion error:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setAuthenticated(false);
    setEmail("");
    setError("");
    setAuthenticatingStep("input");
    setAuthUrl("");
    form.resetFields();
  };

  if (checkingStatus) {
    return (
      <div className={styles.container}>
        <Card title="Google Workspace MCP">
          <p>Checking authentication status...</p>
        </Card>
      </div>
    );
  }

  if (authenticated) {
    return (
      <div className={styles.container}>
        <Card title="Google Workspace MCP" className={styles.card}>
          <div className={styles.successBox}>
            <h2>Google Workspace Connected</h2>
            <p>Authenticated as: {email}</p>
            <Button danger onClick={handleReset}>
              Re-authenticate
            </Button>
          </div>
          <Alert
            message="Google Workspace MCP is now active"
            description={`
              Clerk can now access Gmail, Calendar, Sheets, Docs, Drive, and Contacts.
              Use the MCP page to test available tools.
            `}
            type="success"
            showIcon
            style={{ marginTop: 24 }}
          />
        </Card>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <Card title="Google Workspace MCP Setup" className={styles.card}>
        {error && (
          <Alert
            message="Authentication Error"
            description={error}
            type="error"
            showIcon
            closable
            onClose={() => setError("")}
            style={{ marginBottom: 16 }}
          />
        )}

        {authenticatingStep === "input" && (
          <>
            <Alert
              message="Step 1: Set Up Google OAuth"
              description={
                <div>
                  <p>
                    To use Google Workspace with Clerk, you need OAuth
                    credentials:
                  </p>
                  <ol>
                    <li>Go to Google Cloud Console</li>
                    <li>
                      Create an OAuth 2.0 "Desktop App" credential (or use
                      existing)
                    </li>
                    <li>
                      Download the JSON file or copy Client ID and Secret
                    </li>
                  </ol>
                </div>
              }
              type="info"
              showIcon
              style={{ marginBottom: 24 }}
            />

            <Form
              form={form}
              layout="vertical"
              onFinish={handleSubmitCredentials}
            >
              <Form.Item
                label="Client ID"
                name="client_id"
                rules={[
                  { required: true, message: "Client ID is required" },
                ]}
              >
                <Input
                  placeholder="e.g., 123456789.apps.googleusercontent.com"
                  disabled={loading}
                />
              </Form.Item>

              <Form.Item
                label="Client Secret"
                name="client_secret"
                rules={[
                  { required: true, message: "Client Secret is required" },
                ]}
              >
                <Input.Password
                  placeholder="Your OAuth client secret"
                  disabled={loading}
                />
              </Form.Item>

              <Form.Item
                label="Redirect URI (Optional)"
                name="redirect_uri"
                initialValue="http://localhost"
              >
                <Input
                  placeholder="http://localhost"
                  disabled={loading}
                />
              </Form.Item>

              <Button
                type="primary"
                htmlType="submit"
                loading={loading}
                size="large"
              >
                Start OAuth Flow
              </Button>
            </Form>
          </>
        )}

        {authenticatingStep === "browser" && (
          <>
            <Alert
              message="Step 2: Authorize in Browser"
              description={
                <div>
                  <p>A browser window should open. If not, click the button:</p>
                  <p>
                    If you see <b>localhost refused to connect</b> after consent,
                    copy the full URL from the address bar and paste it in the
                    next step.
                  </p>
                  <Button
                    type="primary"
                    href={authUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ marginTop: 8 }}
                  >
                    Open Authorization URL
                  </Button>
                </div>
              }
              type="warning"
              showIcon
              style={{ marginBottom: 24 }}
            />

            <Button
              type="primary"
              size="large"
              onClick={handleCompleteAuth}
              loading={loading}
            >
              I've Authorized - Enter Code
            </Button>
          </>
        )}
      </Card>

      <Modal
        title="Enter Authorization Code"
        open={codeModalOpen}
        onOk={handleCodeSubmit}
        onCancel={() => setCodeModalOpen(false)}
        okText="Submit"
        okButtonProps={{ loading }}
      >
        <p style={{ marginBottom: 8 }}>
          Paste the full callback URL (e.g. <code>http://localhost/?state=...&code=...</code>)
          or just the authorization code:
        </p>
        <Input.TextArea
          ref={codeInputRef}
          rows={3}
          value={codeInput}
          onChange={(e) => setCodeInput(e.target.value)}
          placeholder="http://localhost/?state=...&code=..."
          onPressEnter={(e) => { e.preventDefault(); handleCodeSubmit(); }}
        />
      </Modal>
    </div>
  );
}
