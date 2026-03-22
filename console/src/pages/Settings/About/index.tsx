import { useState, useEffect } from "react";
import { Button, Typography, Space, Divider } from "antd";
import { GithubOutlined, CheckCircleOutlined, SyncOutlined } from "@ant-design/icons";
import api from "../../../api";

const { Title, Text } = Typography;

const GITHUB_RELEASES_URL =
  "https://github.com/geoffkats/clerk/releases/latest";
const GITHUB_API_URL =
  "https://api.github.com/repos/geoffkats/clerk/releases/latest";

export default function AboutPage() {
  const [currentVersion, setCurrentVersion] = useState<string>("");
  const [latestVersion, setLatestVersion] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  const [checkError, setCheckError] = useState<string>("");
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    api
      .getVersion()
      .then((res) => setCurrentVersion(res?.version ?? ""))
      .catch(() => {});
  }, []);

  const checkForUpdates = async () => {
    setChecking(true);
    setCheckError("");
    setChecked(false);
    setLatestVersion(null);
    try {
      const res = await fetch(GITHUB_API_URL, {
        headers: { Accept: "application/vnd.github+json" },
      });
      if (!res.ok) throw new Error(`GitHub API error: ${res.status}`);
      const data = await res.json();
      const tag: string = (data.tag_name ?? "").replace(/^v/, "");
      setLatestVersion(tag);
      setChecked(true);
    } catch (e) {
      setCheckError(
        e instanceof Error ? e.message : "Could not reach GitHub. Check your internet connection."
      );
    } finally {
      setChecking(false);
    }
  };

  const isUpToDate =
    checked && latestVersion !== null && latestVersion === currentVersion;
  const updateAvailable =
    checked && latestVersion !== null && latestVersion !== currentVersion;

  return (
    <div style={{ maxWidth: 560, padding: "32px 0" }}>
      <Title level={4} style={{ marginBottom: 4 }}>
        Clerk
      </Title>
      <Text type="secondary" style={{ display: "block", marginBottom: 24 }}>
        Intelligent AI Agent by Synthilogic Enterprise
      </Text>

      <Space direction="vertical" size={8} style={{ width: "100%", marginBottom: 24 }}>
        <div>
          <Text type="secondary" style={{ fontSize: 12 }}>
            Installed version
          </Text>
          <div>
            <Text strong>{currentVersion ? `v${currentVersion}` : "—"}</Text>
          </div>
        </div>
        {checked && latestVersion && (
          <div>
            <Text type="secondary" style={{ fontSize: 12 }}>
              Latest release
            </Text>
            <div>
              <Text strong>v{latestVersion}</Text>
            </div>
          </div>
        )}
      </Space>

      <Space wrap>
        <Button
          type="primary"
          icon={checking ? <SyncOutlined spin /> : <CheckCircleOutlined />}
          onClick={checkForUpdates}
          loading={checking}
        >
          Check for Updates
        </Button>
        <Button
          icon={<GithubOutlined />}
          href={GITHUB_RELEASES_URL}
          target="_blank"
          rel="noopener noreferrer"
        >
          View Releases on GitHub
        </Button>
      </Space>

      {checkError && (
        <div style={{ marginTop: 16 }}>
          <Text type="danger">{checkError}</Text>
        </div>
      )}

      {isUpToDate && (
        <div style={{ marginTop: 16 }}>
          <Text style={{ color: "#52c41a" }}>
            <CheckCircleOutlined style={{ marginRight: 6 }} />
            You are on the latest version.
          </Text>
        </div>
      )}

      {updateAvailable && (
        <div style={{ marginTop: 16 }}>
          <Text type="warning">
            A new version <strong>v{latestVersion}</strong> is available.{" "}
            <a href={GITHUB_RELEASES_URL} target="_blank" rel="noopener noreferrer">
              Download it on GitHub.
            </a>
          </Text>
        </div>
      )}

      <Divider style={{ margin: "32px 0 16px" }} />

      <Space direction="vertical" size={4}>
        <Text type="secondary" style={{ fontSize: 12 }}>
          Author: Kato Geoffrey Muwanguzi · Synthilogic Enterprise
        </Text>
        <Text type="secondary" style={{ fontSize: 12 }}>
          Built on{" "}
          <a
            href="https://github.com/agentscope-ai/CoPaw"
            target="_blank"
            rel="noopener noreferrer"
          >
            CoPaw
          </a>{" "}
          (Apache 2.0)
        </Text>
        <Text type="secondary" style={{ fontSize: 12 }}>
          License: Apache 2.0 — see{" "}
          <a
            href="https://github.com/geoffkats/clerk/blob/main/LICENSE"
            target="_blank"
            rel="noopener noreferrer"
          >
            LICENSE
          </a>
        </Text>
      </Space>
    </div>
  );
}
