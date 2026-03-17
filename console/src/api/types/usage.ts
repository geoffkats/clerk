export interface UsageBucket {
  date?: string;
  provider?: string;
  model?: string;
  requests: number;
  tokens: number;
}

export interface UsageSummary {
  window_days: number;
  total_requests: number;
  total_tokens: number;
  avg_tokens_per_request: number;
  input_tokens: number;
  output_tokens: number;
  last_24h_tokens: number;
  by_provider: UsageBucket[];
  by_model: UsageBucket[];
  daily: UsageBucket[];
}
