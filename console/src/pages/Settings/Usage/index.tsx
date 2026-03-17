import { useEffect, useState } from "react";
import { Button } from "@agentscope-ai/design";
import api from "../../../api";
import type { UsageSummary } from "../../../api/types";

function formatNum(n: number): string {
  return new Intl.NumberFormat().format(n || 0);
}

function StatCard(props: { label: string; value: string }) {
  return (
    <div
      style={{
        border: "1px solid #f0f0f0",
        borderRadius: 10,
        padding: 14,
        background: "#fff",
      }}
    >
      <div style={{ color: "#666", fontSize: 12 }}>{props.label}</div>
      <div style={{ fontSize: 22, fontWeight: 600, marginTop: 4 }}>
        {props.value}
      </div>
    </div>
  );
}

export default function UsagePage() {
  const [days, setDays] = useState(7);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [summary, setSummary] = useState<UsageSummary | null>(null);

  const load = async (windowDays: number) => {
    setLoading(true);
    setError("");
    try {
      const data = await api.getUsageSummary(windowDays);
      setSummary(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load usage data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load(days);
  }, [days]);

  return (
    <div style={{ padding: 20 }}>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          marginBottom: 14,
        }}
      >
        <div>
          <h2 style={{ margin: 0 }}>API Usage Dashboard</h2>
          <div style={{ color: "#666", marginTop: 4 }}>
            Monitor token burn rate and model/provider utilization.
          </div>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <Button onClick={() => setDays(1)} type={days === 1 ? "primary" : "default"}>
            1D
          </Button>
          <Button onClick={() => setDays(7)} type={days === 7 ? "primary" : "default"}>
            7D
          </Button>
          <Button onClick={() => setDays(30)} type={days === 30 ? "primary" : "default"}>
            30D
          </Button>
          <Button onClick={() => load(days)} loading={loading}>
            Refresh
          </Button>
        </div>
      </div>

      {error ? (
        <div style={{ color: "#d32029", marginBottom: 10 }}>{error}</div>
      ) : null}

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
          gap: 10,
          marginBottom: 14,
        }}
      >
        <StatCard
          label="Total Requests"
          value={formatNum(summary?.total_requests || 0)}
        />
        <StatCard
          label="Total Tokens"
          value={formatNum(summary?.total_tokens || 0)}
        />
        <StatCard
          label="Input Tokens"
          value={formatNum(summary?.input_tokens || 0)}
        />
        <StatCard
          label="Output Tokens"
          value={formatNum(summary?.output_tokens || 0)}
        />
        <StatCard
          label="Avg Tokens / Request"
          value={formatNum(summary?.avg_tokens_per_request || 0)}
        />
        <StatCard
          label="Last 24h Tokens"
          value={formatNum(summary?.last_24h_tokens || 0)}
        />
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: 12,
        }}
      >
        <div style={{ border: "1px solid #f0f0f0", borderRadius: 10, padding: 12 }}>
          <h3 style={{ marginTop: 0 }}>By Provider</h3>
          {(summary?.by_provider || []).slice(0, 8).map((row, idx) => (
            <div key={idx} style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
              <span>{row.provider || "unknown"}</span>
              <span>{formatNum(row.tokens)} tokens ({formatNum(row.requests)} req)</span>
            </div>
          ))}
        </div>
        <div style={{ border: "1px solid #f0f0f0", borderRadius: 10, padding: 12 }}>
          <h3 style={{ marginTop: 0 }}>By Model</h3>
          {(summary?.by_model || []).slice(0, 8).map((row, idx) => (
            <div key={idx} style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
              <span>{row.model || "unknown"}</span>
              <span>{formatNum(row.tokens)} tokens ({formatNum(row.requests)} req)</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
