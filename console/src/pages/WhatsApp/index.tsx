import { useEffect, useRef, useState } from "react";
import {
  Alert,
  Badge,
  Button,
  Card,
  Empty,
  Input,
  List,
  Space,
  Tag,
  Typography,
} from "antd";
import { Send, Smartphone, Wifi, WifiOff } from "lucide-react";
import { getApiUrl } from "../../api/config";

declare const BASE_URL: string;

const { Text, Title } = Typography;
const { TextArea } = Input;

interface Notification {
  id: string;
  sender: string;
  content: string;
  not_id: string;
  device_webhook_url?: string;
  timestamp: Date;
}

interface ReplyState {
  not_id: string;
  sender: string;
  text: string;
  deviceUrl: string;
  sending: boolean;
}

function getWsUrl(path: string): string {
  const base =
    typeof BASE_URL !== "undefined" && BASE_URL
      ? BASE_URL
      : `${window.location.protocol}//${window.location.host}`;
  const wsBase = base.replace(/^http/, "ws");
  return `${wsBase}/api${path}`;
}

export default function WhatsAppPage() {
  const [connected, setConnected] = useState(false);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [reply, setReply] = useState<ReplyState | null>(null);
  const [deviceUrl, setDeviceUrl] = useState(
    () => localStorage.getItem("macrodroid_webhook_url") ?? ""
  );
  const wsRef = useRef<WebSocket | null>(null);
  const listEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function connect() {
      const ws = new WebSocket(getWsUrl("/whatsapp/ws"));
      wsRef.current = ws;

      ws.onopen = () => setConnected(true);
      ws.onclose = () => {
        setConnected(false);
        setTimeout(connect, 3000);
      };
      ws.onerror = () => ws.close();
      ws.onmessage = (evt) => {
        try {
          const data = JSON.parse(evt.data);
          if (data.type === "WHATSAPP_NOTIFICATION") {
            const incomingDeviceUrl =
              typeof data.device_webhook_url === "string"
                ? data.device_webhook_url.trim()
                : "";
            if (incomingDeviceUrl) {
              setDeviceUrl(incomingDeviceUrl);
              localStorage.setItem("macrodroid_webhook_url", incomingDeviceUrl);
            }
            setNotifications((prev) => [
              ...prev,
              {
                id: crypto.randomUUID(),
                sender: data.sender,
                content: data.content,
                not_id: data.not_id,
                device_webhook_url: incomingDeviceUrl || undefined,
                timestamp: new Date(),
              },
            ]);
          }
        } catch {
          // ignore malformed
        }
      };
    }

    connect();
    return () => {
      wsRef.current?.close();
    };
  }, []);

  useEffect(() => {
    listEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [notifications]);

  const openReply = (n: Notification) => {
    const preferredDeviceUrl = n.device_webhook_url || deviceUrl;
    setReply({
      not_id: n.not_id,
      sender: n.sender,
      text: "",
      deviceUrl: preferredDeviceUrl,
      sending: false,
    });
  };

  const sendReply = async () => {
    if (!reply || !reply.text.trim() || !reply.deviceUrl.trim()) return;
    setReply((r) => r && { ...r, sending: true });

    try {
      const res = await fetch(getApiUrl("/whatsapp/reply"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reply_text: reply.text,
          not_id: reply.not_id,
          device_webhook_url: reply.deviceUrl,
        }),
      });
      if (res.ok) {
        localStorage.setItem("macrodroid_webhook_url", reply.deviceUrl);
        setDeviceUrl(reply.deviceUrl);
        setReply(null);
      } else {
        setReply((r) => r && { ...r, sending: false });
      }
    } catch {
      setReply((r) => r && { ...r, sending: false });
    }
  };

  return (
    <div style={{ maxWidth: 800, margin: "0 auto", padding: "24px 16px" }}>
      {/* Header */}
      <Space style={{ marginBottom: 16 }}>
        <Smartphone size={22} />
        <Title level={4} style={{ margin: 0 }}>
          WhatsApp Bridge
        </Title>
        <Badge
          status={connected ? "success" : "error"}
          text={
            connected ? (
              <Space>
                <Wifi size={12} />
                <Text type="success">Live</Text>
              </Space>
            ) : (
              <Space>
                <WifiOff size={12} />
                <Text type="danger">Reconnecting…</Text>
              </Space>
            )
          }
        />
      </Space>

      {/* Device webhook URL */}
      <Card
        size="small"
        title="MacroDroid Device Webhook URL"
        style={{ marginBottom: 16 }}
      >
        <Input
          placeholder="http://192.168.1.X:PORT/macro/invoke/reply"
          value={deviceUrl}
          onChange={(e) => setDeviceUrl(e.target.value)}
          onBlur={() =>
            deviceUrl && localStorage.setItem("macrodroid_webhook_url", deviceUrl)
          }
          allowClear
        />
        <Text type="secondary" style={{ fontSize: 12 }}>
          Required to send replies back to the phone. Saved automatically.
        </Text>
        <Alert
          style={{ marginTop: 10 }}
          type="info"
          showIcon
          message="Where to get this URL"
          description="In MacroDroid, create your Reply macro using a Webhook Trigger, open that trigger details, and copy its generated webhook URL into this field."
        />
      </Card>

      {/* Notifications list */}
      <Card title="Incoming Notifications" style={{ marginBottom: 16 }}>
        {notifications.length === 0 ? (
          <Empty
            description="Waiting for WhatsApp notifications…"
            image={Empty.PRESENTED_IMAGE_SIMPLE}
          />
        ) : (
          <List
            dataSource={notifications}
            renderItem={(n) => (
              <List.Item
                actions={[
                  <Button
                    key="reply"
                    size="small"
                    icon={<Send size={12} />}
                    onClick={() => openReply(n)}
                  >
                    Reply
                  </Button>,
                ]}
              >
                <List.Item.Meta
                  title={
                    <Space>
                      <Text strong>{n.sender}</Text>
                      <Tag color="blue" style={{ fontSize: 11 }}>
                        {n.not_id}
                      </Tag>
                      <Text type="secondary" style={{ fontSize: 11 }}>
                        {n.timestamp.toLocaleTimeString()}
                      </Text>
                    </Space>
                  }
                  description={n.content}
                />
              </List.Item>
            )}
          />
        )}
        <div ref={listEndRef} />
      </Card>

      {/* Reply panel */}
      {reply && (
        <Card
          title={`Reply to ${reply.sender}`}
          extra={
            <Button size="small" onClick={() => setReply(null)}>
              Cancel
            </Button>
          }
        >
          <Space direction="vertical" style={{ width: "100%" }}>
            {!reply.deviceUrl.trim() && (
              <Alert
                type="warning"
                showIcon
                message="Device webhook URL is missing"
                description="Paste your MacroDroid Reply macro webhook URL below, then send the reply."
              />
            )}
            <Input
              prefix="Device URL"
              value={reply.deviceUrl}
              onChange={(e) =>
                setReply((r) => r && { ...r, deviceUrl: e.target.value })
              }
              size="small"
            />
            <TextArea
              rows={3}
              placeholder="Type your reply…"
              value={reply.text}
              onChange={(e) =>
                setReply((r) => r && { ...r, text: e.target.value })
              }
              onKeyDown={(e) => {
                if (e.key === "Enter" && e.ctrlKey) sendReply();
              }}
              autoFocus
            />
            <Button
              type="primary"
              icon={<Send size={14} />}
              onClick={sendReply}
              loading={reply.sending}
              disabled={!reply.text.trim() || !reply.deviceUrl.trim()}
            >
              Send Reply (Ctrl+Enter)
            </Button>
          </Space>
        </Card>
      )}
    </div>
  );
}
