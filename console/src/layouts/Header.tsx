import { Layout, Button, Tooltip } from "antd";
import { MoonOutlined, SunOutlined } from "@ant-design/icons";
import LanguageSwitcher from "../components/LanguageSwitcher";
import { useTranslation } from "react-i18next";
import { useTheme } from "../styles/ThemeContext";

const { Header: AntHeader } = Layout;

const keyToLabel: Record<string, string> = {
  chat: "nav.chat",
  channels: "nav.channels",
  sessions: "nav.sessions",
  "cron-jobs": "nav.cronJobs",
  skills: "nav.skills",
  mcp: "nav.mcp",
  "agent-config": "nav.agentConfig",
  workspace: "nav.workspace",
  models: "nav.models",
  environments: "nav.environments",
};

interface HeaderProps {
  selectedKey: string;
}

export default function Header({ selectedKey }: HeaderProps) {
  const { t } = useTranslation();
  const { mode, toggle } = useTheme();

  return (
    <AntHeader
      style={{
        height: 64,
        padding: "0 24px",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        background: mode === "dark" ? "#141414" : "#fff",
        borderBottom: `1px solid ${mode === "dark" ? "#303030" : "#f0f0f0"}`,
      }}
    >
      <span style={{ fontSize: 18, fontWeight: 500 }}>
        {t(keyToLabel[selectedKey] || "nav.chat")}
      </span>
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <Tooltip title={mode === "dark" ? "Switch to light mode" : "Switch to dark mode"}>
          <Button
            type="text"
            icon={mode === "dark" ? <SunOutlined /> : <MoonOutlined />}
            onClick={toggle}
            aria-label="Toggle dark mode"
          />
        </Tooltip>
        <LanguageSwitcher />
      </div>
    </AntHeader>
  );
}

